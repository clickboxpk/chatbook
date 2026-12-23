const CACHE = "chatbook-v2";
const FILES = ["./", "index.html", "config.js", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Open instantly from the saved copy, and fetch updates in the background for next time.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const fresh = fetch(e.request.url, { cache: "no-cache" }).then(async (res) => {
    if (res.ok && !res.redirected) await (await caches.open(CACHE)).put(e.request.url, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  // config.js holds the server address, so always prefer the newest one.
  if (url.pathname.endsWith("/config.js")) return e.respondWith(fresh.catch(() => caches.match(e.request.url)));
  e.respondWith(caches.match(e.request.url, { ignoreSearch: true }).then((saved) => saved || fresh));
});
self.addEventListener("push", (e) => {
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    if (list.some((c) => c.visibilityState === "visible")) return;
    return self.registration.showNotification("Chatbook", {
      body: "New message or call. Tap to open.",
      icon: "icon-192.png", badge: "icon-192.png", tag: "chatbook", renotify: true, vibrate: [300, 100, 300],
    });
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) =>
    list.length ? list[0].focus() : self.clients.openWindow("./")));
});
