/*
 * Pawgaling's service worker. It shows reminder push notifications and
 * opens the app when one is tapped (messages come from
 * src/lib/notifications/push.ts as { title, body, url, tag }).
 */

// Remove any legacy cached asset buckets from older worker versions and
// claim open tabs so a reminder tap can focus or navigate them right away.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key.startsWith("pawgaling-models-"))
              .map((key) => caches.delete(key)),
          ),
        ),
      self.clients.claim(),
    ]),
  );
});

self.addEventListener("push", (event) => {
  let message = {};
  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") message = parsed;
    } catch {
      message = {};
    }
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "Pawgaling", {
      body: message.body,
      tag: message.tag,
      lang: "en",
      data: { url: message.url || "/home" },
    }),
  );
});

// A tap only ever opens a page of this app: a url on another site, or
// one that isn't a URL at all, opens Home instead.
function appUrl(path) {
  const home = new URL("/home", self.location.origin).href;
  try {
    const url = new URL(path || "/home", self.location.origin);
    return url.origin === self.location.origin ? url.href : home;
  } catch {
    return home;
  }
}

// Focus an open Pawgaling window on the reminder's page, or open one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = appUrl(event.notification.data?.url);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const open = windows.find(
        (client) => new URL(client.url).origin === self.location.origin,
      );
      if (open) {
        try {
          const moved = await open.navigate(url);
          return (moved ?? open).focus();
        } catch {
          // navigate() refuses a window this worker doesn't control;
          // open the page in a new one instead.
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
