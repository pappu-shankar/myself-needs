/*
 * Service worker. It keeps only PUBLIC files: the build's hashed scripts, styles
 * and fonts, the on-device pose models, and one offline page.
 *
 * It never stores a page, a data response, an API reply or a Server Action,
 * because those hold a person's private data and must not outlive their sign-in
 * on a shared device. Pages always go to the network; only when the network
 * cannot be reached does the offline page appear.
 * See docs/architecture/offline.md.
 */
const VERSION = "v1";
const STATIC = `static-${VERSION}`;
const MODELS = `models-${VERSION}`;
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((n) => n !== STATIC && n !== MODELS).map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  // Only a complete, successful answer is kept (not a partial 206 or an error).
  if (response.ok && response.status === 200) cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) ?? Response.error()),
    );
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, STATIC));
    return;
  }
  if (url.pathname.startsWith("/models/")) {
    event.respondWith(cacheFirst(request, MODELS));
  }
  // Everything else goes straight to the network, untouched.
});
