/* MoCourse service worker.
 *
 * Its one job is the phone notification: the server pushes a small JSON payload, and this file shows
 * it even when the site is closed. It caches nothing, so a new deploy is never hidden behind an old
 * service worker (the app's own files are always fetched from the network).
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'MoCourse';
  const options = {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    lang: 'ar',
    dir: 'rtl',
    // the same notification replaces itself instead of piling up
    tag: data.tag || undefined,
    data: { url: data.url || '/notifications' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/notifications';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if ('focus' in client) {
          try {
            await client.navigate(url);
          } catch {
            // an old tab that cannot navigate: focus it anyway
          }
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
