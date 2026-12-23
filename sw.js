/* Caches the app shell so it keeps working with no connection after the first visit. */
const CACHE = "bsic-v19";
const FILES = [
  "./", "index.html", "css/style.css", "data/game-data.js", "data/how-to-play.js",
  "data/pose-catalog.js",
  "js/logic.js", "js/audio.js", "js/settings.js", "js/howto.js", "js/poses.js", "js/app.js", "js/login.js",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// Network first so edits to data/game-data.js show up on the next load; cache when offline.
// "no-cache" revalidates with the server, so the host's HTTP caching can't serve stale files.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache" })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
