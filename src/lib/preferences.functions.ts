import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
const input = z.object({ token: z.string().min(1) });
export const getPreferences = createServerFn({ method: 'POST' }).inputValidator(input).handler(async ({ data }) => {
  const { verifyToken } = await import('./session-token.server');
  const who = await verifyToken(data.token);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await supabaseAdmin.from('app_meta').select('value').eq('key', `language:${who.seller_id}`).maybeSingle();
  if (error) throw new Error(error.message);
  const value = row?.value;
  return { language: value === 'en' || value === 'ru' ? value : 'kk' as const };
});
export const savePreferences = createServerFn({ method: 'POST' }).inputValidator(input.extend({ language: z.enum(['kk', 'en', 'ru']) })).handler(async ({ data }) => {
  const { verifyToken } = await import('./session-token.server');
  const who = await verifyToken(data.token);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.from('app_meta').upsert({ key: `language:${who.seller_id}`, value: data.language });
  if (error) throw new Error(error.message);
  return { ok: true };
});
