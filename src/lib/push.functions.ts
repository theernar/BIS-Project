import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { canRegisterPush, closingTotals } from './push-logic';
import type { DB } from './crm-logic';
import type { StoreOpening } from './opening-logic';
const auth = z.object({ token: z.string().min(1) });
export const registerPushDevice = createServerFn({ method: 'POST' }).inputValidator(auth.extend({ deviceToken: z.string().min(20).max(4096), enabled: z.boolean() })).handler(async ({ data }) => {
  const { verifyToken } = await import('./session-token.server');
  const who = await verifyToken(data.token);
  if (!canRegisterPush(who.role)) throw new Error('Бұл өзгерісті тек әкімші жасай алады');
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  if (!data.enabled) {
    const { error } = await db.from('push_devices').delete().eq('device_token', data.deviceToken).eq('seller_id', who.seller_id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await db.from('push_devices').upsert({ device_token: data.deviceToken, seller_id: who.seller_id, enabled: true, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  }
  return { ok: true };
});
export const devicePushStatus = createServerFn({ method: 'POST' }).inputValidator(auth.extend({ deviceToken: z.string() })).handler(async ({ data }) => {
  const { verifyToken } = await import('./session-token.server');
  const who = await verifyToken(data.token);
  if (!canRegisterPush(who.role)) return { enabled: false };
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await db.from('push_devices').select('enabled').eq('device_token', data.deviceToken).eq('seller_id', who.seller_id).maybeSingle();
  if (error) throw new Error(error.message);
  return { enabled: row?.enabled === true };
});
export const closeCashRegister = createServerFn({ method: 'POST' }).inputValidator(auth.extend({ openingId: z.string().min(1).max(200) })).handler(async ({ data }) => {
  const { verifyToken } = await import('./session-token.server');
  const who = await verifyToken(data.token);
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  let { data: opening } = await db.from('store_openings').select('*').eq('opening_id', data.openingId).eq('employee_id', who.employee_id).maybeSingle();
  if (!opening) {
    // The opening may never have reached the database (e.g. opened on an older version or a failed save).
    // The id is "<employee_id>-<opened ms>", so restore it for this employee before closing.
    const [emp, ms] = data.openingId.split('-');
    const openedAt = new Date(Number(ms));
    if (Number(emp) !== who.employee_id || !Number.isFinite(openedAt.getTime()) || openedAt.getTime() > Date.now()) throw new Error('Касса табылмады. Жүйеге қайта кіріңіз');
    const { almatyParts } = await import('./opening-logic');
    const { date, time } = almatyParts(openedAt);
    const { data: emps } = await db.from('employees').select('full_name').eq('employee_id', who.employee_id).maybeSingle();
    const full_name = emps?.full_name ?? (who.role !== 'seller' ? 'Администратор' : who.seller_id);
    const { error: insError } = await db.from('store_openings').upsert({ opening_id: data.openingId, employee_id: who.employee_id, full_name, date, time, opened_at: openedAt.toISOString() }, { onConflict: 'opening_id', ignoreDuplicates: true });
    if (insError) throw new Error(insError.message);
    ({ data: opening } = await db.from('store_openings').select('*').eq('opening_id', data.openingId).eq('employee_id', who.employee_id).maybeSingle());
    if (!opening) throw new Error('Касса табылмады. Жүйеге қайта кіріңіз');
  }
  const now = new Date();
  const { error } = await db.rpc('close_cash_for_push', { p_opening_id: data.openingId, p_employee_id: who.employee_id, p_closed_at: now.toISOString(), p_notify: who.role === 'seller' });
  if (error) throw new Error(error.message);
  if (who.role !== 'seller') return { closed: true, notification: 'not-required' };
  const { loadAll } = await import('./db-sync.server');
  const all = await loadAll() as unknown as DB;
  const totals = closingTotals(all, opening as StoreOpening, now);
  const name = all.employees.find(e => e.employee_id === who.employee_id)?.full_name ?? opening.full_name;
  const format = (n: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n);
  const title = 'Касса жабылды';
  const body = `Қызметкер ${name} кассаны сәтті жапты.\n\nБүгінгі жалпы сатылым: ${format(totals.daily)} ₸\n\nАйлық жалпы касса: ${format(totals.monthly)} ₸`;
  const { error: bodyError } = await db.from('cash_push_events').update({ body }).eq('opening_id', data.openingId).is('body', null);
  if (bodyError) throw new Error(bodyError.message);
  const apiKey = process.env['LOVABLE_API_KEY'];
  const connectionKey = process.env['FIREBASE_MESSAGING_API_KEY'];
  if (!apiKey || !connectionKey) return { closed: true, notification: 'not-configured' };
  const { data: deliveries, error: deliveryError } = await db.from('cash_push_deliveries').select('device_token').eq('opening_id', data.openingId).eq('status', 'pending');
  if (deliveryError) throw new Error(deliveryError.message);
  let failed = false;
  await Promise.all((deliveries ?? []).map(async delivery => {
    // Atomic claim: repeated closing calls cannot send to the same device twice.
    const { data: claimed, error: claimError } = await db.from('cash_push_deliveries').update({ status: 'sending' }).eq('opening_id', data.openingId).eq('device_token', delivery.device_token).eq('status', 'pending').select('device_token');
    if (claimError) throw new Error(claimError.message);
    if (!claimed?.length) return;
    const { data: device } = await db.from('push_devices').select('enabled').eq('device_token', delivery.device_token).maybeSingle();
    if (!device?.enabled) return;
    try {
      const send = () => fetch('https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send', {
        method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'X-Connection-Api-Key': connectionKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token: delivery.device_token, data: { title, body, path: '/dashboard', openingId: data.openingId }, webpush: { headers: { TTL: '86400', Urgency: 'high' } } } }),
      });
      let response = await send();
      for (let attempt = 0; attempt < 2 && (response.status === 429 || response.status >= 500); attempt++) {
        await response.text();
        await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
        response = await send();
      }
      if (!response.ok) {
        const detail = await response.text();
        console.error(`Firebase push failed [${response.status}]: ${detail}`);
        failed = true;
        await db.from('cash_push_deliveries').update({ status: 'failed', error: `[${response.status}] ${detail}` }).eq('opening_id', data.openingId).eq('device_token', delivery.device_token);
        if ((response.status === 404 && detail.includes('UNREGISTERED')) || (response.status === 400 && detail.includes('INVALID_ARGUMENT'))) await db.from('push_devices').delete().eq('device_token', delivery.device_token);
        return;
      }
      await db.from('cash_push_deliveries').update({ status: 'sent', error: null }).eq('opening_id', data.openingId).eq('device_token', delivery.device_token);
    } catch (err) {
      failed = true;
      const message = err instanceof Error ? err.message : 'Push delivery failed';
      await db.from('cash_push_deliveries').update({ status: 'failed', error: message }).eq('opening_id', data.openingId).eq('device_token', delivery.device_token);
    }
  }));
  return { closed: true, notification: failed ? 'failed' : deliveries?.length ? 'sent' : 'no-devices' };
});
