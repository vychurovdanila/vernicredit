/*
 * Vernicredit — basic PWA service worker.
 *
 * Responsibilities:
 *  - Cache the app shell for fast repeat visits (network-first for navigation
 *    so freshly deployed HTML is never stuck behind a stale cache).
 *  - Handle Web Push messages and focus/open the personal cabinet (/lk) when
 *    the user taps a notification.
 */

const CACHE_NAME = "vernicredit-shell-v4";
const APP_SHELL = ["/lk", "/manifest.webmanifest", "/icon.svg"];

// Pre-cache the minimal shell. Individual failures must not abort install.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          APP_SHELL.map((url) => cache.add(url).catch(() => undefined)),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

// Drop outdated caches and take control of open tabs immediately.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Navigation requests: network first, fall back to the cached cabinet shell.
// Other GET requests: cache first, then network (with a runtime cache fill).
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, copy))
            .catch(() => undefined);
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match("/lk")),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          // Only same-origin successful responses are worth caching.
          if (response.ok && new URL(request.url).origin === self.location.origin) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(() => cached);
    }),
  );
});

// Incoming Web Push: show a branded notification pointing to the cabinet.
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = payload.title || "Vernicredit";
  const options = {
    body: payload.body || "Новое обновление по вашей заявке",
    icon: payload.icon || "/icon.svg",
    badge: "/icon.svg",
    data: { url: payload.url || "/lk" },
    tag: payload.tag || "vernicredit",
    renotify: true,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click: focus an existing cabinet tab or open a new one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/lk";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          const clientUrl = new URL(client.url);
          if (clientUrl.origin === self.location.origin && "focus" in client) {
            client.navigate(targetUrl).catch(() => undefined);
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      }),
  );
});