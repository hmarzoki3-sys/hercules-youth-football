/* جمعية شباب هيركوليس — Service Worker (PWA) */
/* Bump this version on every release so old caches are deleted. */
const CACHE = "hercules-v20-2026-12-16";
const APP_SHELL = [
  "./",
  "./index.html",
  "./admin.html",
  "./config.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(
        APP_SHELL.map((path) =>
          // Bypass the HTTP cache so a new worker never precaches stale pages.
          fetch(path, { cache: "no-store", credentials: "same-origin" })
            .then((res) => {
              if (res && res.ok) return cache.put(path, res);
              return undefined;
            })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isFreshRequest(req, url) {
  // HTML, config and the manifest must always come from the network first,
  // otherwise the installed app keeps showing the old version.
  return req.mode === "navigate" ||
    req.destination === "document" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith("/config.js") ||
    url.pathname.endsWith("/manifest.webmanifest");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Never cache Supabase API/auth (or any cross-origin request): network only.
  if (url.origin !== self.location.origin ||
      url.hostname.endsWith(".supabase.co") ||
      url.pathname.includes("/auth/") ||
      url.pathname.includes("/rest/")) {
    return; // let the browser do a normal network fetch
  }

  // Pages / config / manifest: NETWORK-FIRST with no-store (bypasses the
  // HTTP cache too), cache only as an offline fallback.
  if (isFreshRequest(req, url)) {
    event.respondWith(
      fetch(req.url, { cache: "no-store", credentials: "same-origin" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            const cleanUrl = url.origin + url.pathname;
            caches.open(CACHE).then((cache) => cache.put(cleanUrl, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((cached) => cached ||
              caches.match(url.pathname.includes("admin") ? "./admin.html" : "./index.html"))
        )
    );
    return;
  }

  // Other static same-origin files (icons etc.): stale-while-revalidate.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
