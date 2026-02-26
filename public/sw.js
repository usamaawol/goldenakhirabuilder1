const CACHE_NAME = "ramadan-faith-v2";
const RUNTIME_CACHE = "ramadan-faith-runtime-v2";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/quran-text.json",
  "/manifest.json",
  "/favicon.ico",
  "/icon-192.png",
  "/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests except Firebase
  if (url.origin !== location.origin && !url.hostname.includes("firebase") && !url.hostname.includes("googleapis")) {
    return;
  }

  // Network first for API calls (Firebase/Firestore)
  if (url.hostname.includes("firestore") || url.hostname.includes("firebase") || url.hostname.includes("googleapis")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cache first for static assets
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      
      return fetch(request)
        .then((response) => {
          if (!response || response.status !== 200 || response.type === "error") {
            return response;
          }
          
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => {
          // Fallback to index.html for navigation requests
          if (request.destination === "document") {
            return caches.match("/index.html");
          }
        });
    })
  );
});

