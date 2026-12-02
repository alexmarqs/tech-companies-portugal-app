// Web Push service worker. No fetch handler and no caching on purpose, so it
// can never interfere with Next.js routing.
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon,
      badge: "/assets/images/logo-192.png",
      // a newer push replaces an unread older one
      tag: "weekly-new-companies",
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.url ?? "/"));
});
