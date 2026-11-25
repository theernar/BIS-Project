// Messaging only; no application-shell caching.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL('/dashboard', self.location.origin).href;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (existing) { await existing.navigate(url); await existing.focus(); }
    else await self.clients.openWindow(url);
  })());
});
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');
firebase.initializeApp(Object.fromEntries(new URL(self.location).searchParams));
firebase.messaging().onBackgroundMessage(payload => {
  // Messages with a notification block are already shown by Firebase; avoid duplicates.
  if (payload.notification) return;
  const data = payload.data || {};
  return self.registration.showNotification(data.title || 'Касса жабылды', {
    body: data.body || '', icon: '/icons/icon-192.png', tag: data.tag || data.openingId,
    data: { path: '/dashboard' },
  });
});
