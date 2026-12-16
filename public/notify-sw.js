// Loaded by the generated service worker: tapping a Mansoorah alert opens (or focuses) the right page.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.navigate(url).catch(() => {});
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});

// Web push from the server (the `push` edge function): the customer gets the alert even with the site closed.
self.addEventListener('push', (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { body: event.data ? event.data.text() : '' };
  }
  const base = self.registration.scope;
  const icon = base + 'brand/icon-192.png';
  event.waitUntil(
    self.registration.showNotification(d.title || 'Mansoorah', {
      body: d.body || '',
      icon,
      badge: icon,
      tag: d.tag || 'mansoorah',
      data: { url: base + String(d.path || 'bookings').replace(/^\//, '') },
    }),
  );
});
