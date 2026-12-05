/* The MetaVerse Sagas: service worker for pop-up notifications (v20). It doesn't cache anything. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) { m = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || 'The MetaVerse Sagas', {
    body: m.body || '', icon: '/img/icon-192.png', badge: '/img/badge-96.png', image: m.image || undefined,
    tag: m.tag || undefined, data: { url: m.url || '/' }, lang: 'en'
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if (list[i].url === url && 'focus' in list[i]) return list[i].focus(); }
    for (var j = 0; j < list.length; j++) { if (new URL(list[j].url).origin === self.location.origin && 'navigate' in list[j]) return list[j].navigate(url).then(function (c) { return c && c.focus(); }); }
    return self.clients.openWindow(url);
  }));
});
