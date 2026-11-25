import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { toast } from 'sonner';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/session';
import { enablePush, type PushResult } from '@/lib/push';
import { registerPushDevice, devicePushStatus } from '@/lib/push.functions';
import { t, useLanguage } from '@/lib/i18n';
export function NotificationSettings() {
  useLanguage();
  const session = useSession();
  const save = useServerFn(registerPushDevice);
  const statusFn = useServerFn(devicePushStatus);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<PushResult['status'] | 'error' | null>(null);
  useEffect(() => {
    const token = localStorage.getItem('aza-push-device');
    if (token && session?.token) void statusFn({ data: { token: session.token, deviceToken: token } }).then(r => setEnabled(r.enabled)).catch(() => setStatus('error'));
  }, [session?.token, statusFn]);
  if (!session) return null;
  const messages = {
    'not-configured': t('Firebase байланысында Include web push параметрін қосыңыз.'),
    unsupported: t('Бұл браузер хабарландыруларды қолдамайды. iPhone құрылғысында қолданбаны басты экранға қосып ашыңыз.'),
    'open-in-new-tab': t('Хабарландыруларды қосу үшін қолданбаны бөлек қойындыда немесе жарияланған сайтта ашыңыз.'),
    denied: t('Хабарландыруларға рұқсат берілмеді. Браузердің сайт параметрлерінен рұқсатты қосыңыз.'),
    error: t('Хабарландыруларды сақтау мүмкін болмады. Қайталап көріңіз.'),
    registered: t('Осы құрылғыда хабарландырулар қосылды.'),
  };
  const toggle = async () => {
    if (!session.token || busy) return;
    setBusy(true); setStatus(null);
    try {
      if (enabled) {
        const token = localStorage.getItem('aza-push-device');
        if (token) await save({ data: { token: session.token, deviceToken: token, enabled: false } });
        localStorage.removeItem('aza-push-device');
        setEnabled(false);
      } else {
        const result = await enablePush();
        setStatus(result.status);
        if (result.status === 'registered') {
          await save({ data: { token: session.token, deviceToken: result.token, enabled: true } });
          localStorage.setItem('aza-push-device', result.token);
          setEnabled(true);
        }
      }
    } catch { setStatus('error'); toast.error(messages.error); }
    finally { setBusy(false); }
  };
  return <section className="mb-6 border-y border-border py-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">{t('Push хабарландырулар')}</h2><Button variant="outline" disabled={busy} onClick={toggle}>{enabled ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}{busy ? t('Күтіңіз…') : enabled ? t('Хабарландыруларды өшіру') : t('Хабарландыруларды қосу')}</Button></div>{status && <p role="status" className="mt-3 text-sm text-muted-foreground">{messages[status]}</p>}{status === 'open-in-new-tab' && <Button asChild variant="link" className="mt-2"><a href="https://snapshot-scope-studio-21.lovable.app/profile" target="_blank" rel="noopener noreferrer">{t('Бөлек қойындыда ашу')}</a></Button>}</section>;
}

/** Silently refreshes this device's push token on every app load so subscriptions never go stale. */
export function PushRefresh() {
  const session = useSession();
  const save = useServerFn(registerPushDevice);
  useEffect(() => {
    const old = localStorage.getItem('aza-push-device');
    if (!session?.token || !old || typeof Notification === 'undefined' || Notification.permission !== 'granted' || window.top !== window.self) return;
    const auth = session.token;
    void enablePush().then(async (r) => {
      if (r.status !== 'registered') return;
      if (r.token !== old) await save({ data: { token: auth, deviceToken: old, enabled: false } }).catch(() => {});
      await save({ data: { token: auth, deviceToken: r.token, enabled: true } });
      localStorage.setItem('aza-push-device', r.token);
    }).catch(() => {});
  }, [session?.token, save]);
  return null;
}
