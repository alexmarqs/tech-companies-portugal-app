// Web Push service worker. No fetch handler and no caching on purpose, so it
// can never interfere with Next.js routing.
const FALLBACK_TITLE = "Tech Companies Portugal";
const APP_ICON = "/assets/images/logo-192.png";

const readPayload = (event) => {
  try {
    return event.data?.json() ?? {};
  } catch {
    // not JSON: show the text as the body
    return { body: event.data?.text() };
  }
};


self.addEventListener("push", (event) => {
  const data = readPayload(event);
  event.waitUntil(
    self.registration.showNotification(data.title || FALLBACK_TITLE, {
      body: data.body,
      icon: data.icon || APP_ICON,
      badge: APP_ICON,
      // a newer push replaces an unread older one
      tag: "weekly-new-companies",
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(
    event.notification.data?.url ?? "/",
    self.location.origin,
  ).href;

  event.waitUntil(
    (async () => {
      const windows = await clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      // reuse a tab already on the site rather than opening another one
      const existing =
        windows.find((client) => client.url === url) ??
        windows.find(
          (client) => new URL(client.url).origin === self.location.origin,
        );

      if (existing) {
        try {
          const focused = await existing.focus();
          // navigate() rejects for tabs this worker does not control
          if (focused.url !== url) await focused.navigate(url);
          return;
        } catch {
          // fall through and open a new window
        }
      }
      await clients.openWindow(url);
    })(),
  );
});
