// «نجومي» offline service worker — precaches the whole program (app, font,
// icons and all 199 voice clips) so it works without internet after the
// first load. Bump happens automatically: the cache name carries a build hash.
const CACHE = "nujoomi-text-chunks-9e07f894";
const PRECACHE = ["./", "./index.html", "./app.js", "./audio-data-1.js", "./audio-data-2.js", "./audio-data-3.js", "./audio-data-4.js", "./audio-data-5.js", "./audio-data-6.js", "./audio-data-7.js", "./audio-data-8.js", "./app.css", "./manifest.webmanifest", "./privacy.html"];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
