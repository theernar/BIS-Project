export type PushResult = { status: 'registered'; token: string } | { status: 'not-configured' | 'unsupported' | 'open-in-new-tab' | 'denied' };
export async function enablePush(): Promise<PushResult> {
  if (window.top !== window.self) return { status: 'open-in-new-tab' };
  const appId = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID'];
  const vapidKey = import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY'];
  const config = { apiKey: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY'], projectId: import.meta.env['VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID'], appId, messagingSenderId: appId?.split(':')[1] ?? '' };
  if (!config.apiKey || !config.projectId || !appId || !vapidKey || !config.messagingSenderId) return { status: 'not-configured' };
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return { status: 'unsupported' };
  const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
  if (!(await isSupported())) return { status: 'unsupported' };
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') return { status: 'denied' };
  // Dedicated scope keeps the offline app-shell worker intact.
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${new URLSearchParams(config)}`, { scope: '/firebase-push/' });
  const { initializeApp, getApps } = await import('firebase/app');
  const app = getApps().find(a => a.name === 'aza-push') ?? initializeApp(config, 'aza-push');
  const messaging = getMessaging(app);
  try {
    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
    return token ? { status: 'registered', token } : { status: 'denied' };
  } catch (error) {
    if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'NotAllowedError')) return { status: 'denied' };
    throw error;
  }
}
