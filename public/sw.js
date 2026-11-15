/*
 * Pawgaling's service worker. For now it only shows reminder push
 * notifications and opens the app when one is tapped; offline support can
 * build on it with the PWA work. Messages come from
 * src/lib/notifications/push.ts as { title, body, url, tag }.
 */

// Settings registers this worker when push is turned on, so pages that
// were already open aren't its own until they reload. Claiming them lets
// a tap on a reminder move one of those windows to the reminder's page.
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  const message = event.data ? event.data.json() : {};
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
