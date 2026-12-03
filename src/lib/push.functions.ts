import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { canRegisterPush, closingTotals } from './push-logic';
import { LOW_STOCK_THRESHOLD, type DB } from './crm-logic';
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
    const { error } = await db.from('push_devices').upsert({ device_token: data.deviceToken, seller_id: who.seller_id, role: who.role, enabled: true, updated_at: new Date().toISOString() });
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
    const full_name = emps?.full_name ?? (who.role === 'admin' ? 'Администратор' : who.seller_id);
    const { error: insError } = await db.from('store_openings').upsert({ opening_id: data.openingId, employee_id: who.employee_id, full_name, date, time, opened_at: openedAt.toISOString() }, { onConflict: 'opening_id', ignoreDuplicates: true });
    if (insError) throw new Error(insError.message);
    ({ data: opening } = await db.from('store_openings').select('*').eq('opening_id', data.openingId).eq('employee_id', who.employee_id).maybeSingle());
    if (!opening) throw new Error('Касса табылмады. Жүйеге қайта кіріңіз');
  }
  const now = new Date();
  const { error } = await db.rpc('close_cash_for_push', { p_opening_id: data.openingId, p_employee_id: who.employee_id, p_closed_at: now.toISOString(), p_notify: true });
  if (error) throw new Error(error.message);
  const { loadAll } = await import('./db-sync.server');
  const all = await loadAll() as unknown as DB;
  const totals = closingTotals(all, opening as StoreOpening, now);
  const name = all.employees.find(e => e.employee_id === who.employee_id)?.full_name ?? opening.full_name;
  const format = (n: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n);
  const title = 'Касса жабылды';
  const closeTime = almatyTime(now);
  const body = `Кассир: ${name}\nЖабылу уақыты: ${closeTime}\nБүгінгі жалпы сатылым: ${format(totals.daily)} ₸\nАйлық жалпы сатылым: ${format(totals.monthly)} ₸`;
  const { error: bodyError } = await db.from('cash_push_events').update({ body }).eq('opening_id', data.openingId).is('body', null);
  if (bodyError) throw new Error(bodyError.message);
  const apiKey = process.env['LOVABLE_API_KEY'];
  const connectionKey = process.env['FIREBASE_MESSAGING_API_KEY'];
  if (!apiKey || !connectionKey) return { closed: true, notification: 'not-configured' };
  const allowed = new Set((await recipients(db, ['admin', 'executive'])).map(d => d.device_token));
  const { data: pending, error: deliveryError } = await db.from('cash_push_deliveries').select('device_token').eq('opening_id', data.openingId).eq('status', 'pending');
  const deliveries = (pending ?? []).filter(d => allowed.has(d.device_token));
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
        body: JSON.stringify({ message: { token: delivery.device_token, data: { title, body, path: '/dashboard', openingId: data.openingId }, webpush: webpush(title, body, `close:${data.openingId}`) } }),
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
        if (isStaleToken(response.status, detail)) await db.from('push_devices').delete().eq('device_token', delivery.device_token);
        return;
      }
      await db.from('cash_push_deliveries').update({ status: 'sent', error: null }).eq('opening_id', data.openingId).eq('device_token', delivery.device_token);
    } catch (err) {
      failed = true;
      const message = err instanceof Error ? err.message : 'Push delivery failed';
      await db.from('cash_push_deliveries').update({ status: 'failed', error: message }).eq('opening_id', data.openingId).eq('device_token', delivery.device_token);
    }
  }));
  await checkLowStock(db).catch(() => {});
  return { closed: true, notification: failed ? 'failed' : deliveries?.length ? 'sent' : 'no-devices' };
});

// Only a genuinely dead token is removed; other 400s (payload problems) must not wipe subscriptions.
function isStaleToken(status: number, detail: string) {
  return (status === 404 && detail.includes('UNREGISTERED')) || (status === 400 && /registration token|UNREGISTERED/i.test(detail));
}
// Visible notification for every browser (iOS drops data-only pushes); the worker shows data-only ones itself.
const webpush = (title: string, body: string, tag: string) => ({ headers: { TTL: '86400', Urgency: 'high' }, notification: { title, body, icon: '/icons/icon-192.png', tag }, fcm_options: { link: '/dashboard' } });
const almatyTime = (d: Date) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit' }).format(d);
// Recipients follow each account's current role and active status, not the role saved when the device subscribed.
async function recipients(db: any, roles: string[]): Promise<{ device_token: string }[]> {
  const { data: devices } = await db.from('push_devices').select('device_token,seller_id').eq('enabled', true);
  const { data: accs } = await db.from('employee_accounts').select('username,role,active');
  const ok = new Set((accs ?? []).filter((a: any) => a.active && roles.includes(a.role)).map((a: any) => a.username));
  return (devices ?? []).filter((d: any) => ok.has(d.seller_id));
}
export async function notifyNewEmployee(db: any, employeeId: number, fullName: string, position: string) {
  await sendToRoles(db, `staff:${employeeId}:${Date.now()}`, ['admin', 'executive'], 'Жаңа қызметкер', `${fullName} жүйеге тіркелді.\nЛауазымы: ${position}`).catch(e => console.error('New employee push failed', e));
}
type Who = { employee_id: number; role: string };
async function sendToRoles(db: any, key: string, roles: string[], title: string, body: string) {
  // Dedupe: the event key is recorded once; repeated calls send nothing.
  const { data: ins, error } = await db.from('push_events').insert({ event_key: key, title, body }).select('event_key');
  if (error) { if (error.code === '23505') return 'duplicate'; throw new Error(error.message); }
  if (!ins?.length) return 'duplicate';
  const apiKey = process.env['LOVABLE_API_KEY'];
  const connectionKey = process.env['FIREBASE_MESSAGING_API_KEY'];
  if (!apiKey || !connectionKey) return 'not-configured';
  const devices = await recipients(db, roles);
  await Promise.all((devices ?? []).map(async (d: { device_token: string }) => {
    try {
      const res = await fetch('https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send', {
        method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'X-Connection-Api-Key': connectionKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token: d.device_token, data: { title, body, path: '/dashboard', tag: key }, webpush: webpush(title, body, key) } }),
      });
      if (!res.ok) {
        const detail = await res.text();
        console.error(`Firebase push failed [${res.status}]: ${detail}`);
        if (isStaleToken(res.status, detail)) await db.from('push_devices').delete().eq('device_token', d.device_token);
      }
    } catch (e) { console.error('Push delivery failed', e); }
  }));
  return 'sent';
}
const MANAGERS = ['admin', 'executive'];
const fmt = (n: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n);
async function checkLowStock(db: any) {
  const { data: products } = await db.from('products').select('product_id,name,stock_qty');
  const { data: alerts } = await db.from('low_stock_alerts').select('product_id');
  const flagged = new Set((alerts ?? []).map((a: { product_id: number }) => a.product_id));
  for (const p of products ?? []) {
    if (p.stock_qty >= LOW_STOCK_THRESHOLD && flagged.has(p.product_id)) await db.from('low_stock_alerts').delete().eq('product_id', p.product_id);
    if (p.stock_qty < LOW_STOCK_THRESHOLD && !flagged.has(p.product_id)) {
      const { data: ins } = await db.from('low_stock_alerts').upsert({ product_id: p.product_id }, { onConflict: 'product_id', ignoreDuplicates: true }).select('product_id');
      if (ins?.length) await sendToRoles(db, `low:${p.product_id}:${Date.now()}`, ['admin', 'executive', 'seller'], 'Тауар қоры азайды', `${p.name} тауарының қоймада қалған саны: ${p.stock_qty} дана. Тауар қорын толықтыру қажет.`);
    }
  }
}
export const notifyEvent = createServerFn({ method: 'POST' }).inputValidator(auth.extend({ kind: z.enum(['open', 'sale', 'stock']), openingId: z.string().max(200).optional() })).handler(async ({ data }) => {
  const { verifyToken } = await import('./session-token.server');
  const who: Who = await verifyToken(data.token);
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  if (data.kind === 'open' && data.openingId) {
    const { data: o } = await db.from('store_openings').select('*').eq('opening_id', data.openingId).eq('employee_id', who.employee_id).maybeSingle();
    if (!o) return { status: 'not-found' };
    await sendToRoles(db, `open:${o.opening_id}`, MANAGERS, 'Касса ашылды', `Кассир: ${o.full_name}\nАшылу уақыты: ${o.date} ${String(o.time).slice(0, 5)}`);
  }
  if (data.kind === 'sale') {
    const { data: order } = await db.from('orders').select('*').eq('employee_id', who.employee_id).eq('status', 'Paid').order('order_id', { ascending: false }).limit(1).maybeSingle();
    if (order) {
      const { data: items } = await db.from('order_items').select('product_id,quantity,unit_price').eq('order_id', order.order_id);
      const ids = (items ?? []).map(i => i.product_id);
      const { data: prods } = ids.length ? await db.from('products').select('product_id,name').in('product_id', ids) : { data: [] };
      const { data: today } = await db.from('orders').select('order_id').eq('status', 'Paid').eq('order_date', order.order_date);
      const todayIds = (today ?? []).map(o => o.order_id);
      const { data: todayItems } = todayIds.length ? await db.from('order_items').select('quantity,unit_price').in('order_id', todayIds) : { data: [] };
      const daily = (todayItems ?? []).reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0);
      const lines = (items ?? []).map(i => `Тауар: ${prods?.find(p => p.product_id === i.product_id)?.name ?? '—'}\nСатылған саны: ${i.quantity} дана`).join('\n');
      await sendToRoles(db, `sale:${order.order_id}:${order.order_date}:${order.total_amount}:${order.seller_name ?? ''}`, MANAGERS, 'Жаңа сатылым', `${lines}\nБүгінгі жалпы сатылым: ${fmt(daily)} ₸`);
    }
  }
  await checkLowStock(db);
  return { status: 'ok' };
});
