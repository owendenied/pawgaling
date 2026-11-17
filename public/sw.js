/*
 * Pawgaling's service worker. It shows reminder push notifications and
 * opens the app when one is tapped (messages come from
 * src/lib/notifications/push.ts as { title, body, url, tag }), and it
 * keeps the 3D pet and room models, so rooms draw at once on later visits
 * and keep drawing if the connection drops while the app is open.
 */

// The 3D models: public files, the same for everyone. Nothing personal is
// kept: pages and signed photo links always go to the network.
const MODELS = "pawgaling-models-v1";
const MODEL_PATH = /^\/(avatar|rooms)\/[a-z-]+\.glb$/;

// Old caches from an earlier version of this worker are let go.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("pawgaling-models-") && key !== MODELS,
            )
            .map((key) => caches.delete(key)),
        ),
      ),
  );
});

// A model is served from the cache straight away and refreshed in the
// background, so a new export reaches the next visit (stale while
// revalidate). Without a connection, the cached copy is all there is.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !MODEL_PATH.test(url.pathname)) {
    return;
  }
  event.respondWith(
    caches.open(MODELS).then(async (cache) => {
      const cached = await cache.match(request);
      const fresh = fetch(request)
        .then((response) => {
          if (response.ok) void cache.put(request, response.clone());
          return response;
        })
        .catch(() => cached);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      return fresh;
    }),
  );
});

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
