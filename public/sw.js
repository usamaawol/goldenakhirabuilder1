const CACHE_NAME = "golden-akhira-v8";
const RUNTIME_CACHE = "golden-akhira-runtime-v5";
const AUDIO_CACHE_NAME = "ramadan-faith-audio-v1";
const AZAN_CACHE_NAME = "golden-akhira-azan-v1";
const BUILD_ASSETS = /* __BUILD_ASSETS__ */ [];
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/quran-text.json",
  "/manifest.json",
  "/favicon.ico",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
  "/logo.jpg",
  "/audio/makkah-azan.mp3",
];

self.addEventListener("install", (event) => {
  const assetsToCache = [...new Set([...STATIC_ASSETS, ...BUILD_ASSETS])];
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(assetsToCache.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE && k !== AUDIO_CACHE_NAME && k !== AZAN_CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Quran audio: serve from explicit offline cache when present; otherwise stream from network.
  // Do NOT auto-cache streamed audio into the offline-audio cache (only explicit downloads go there).
  if (url.hostname === "cdn.islamic.network" && url.pathname.includes("/quran/audio/")) {
    event.respondWith(
      caches.open(AUDIO_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          return await fetch(request);
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  // Azan audio: serve from explicit offline Azan cache when present; otherwise stream from network.
  if (url.pathname.endsWith(".mp3") || url.hostname === "archive.org" || url.hostname.endsWith(".archive.org")) {
    event.respondWith(
      caches.open(AZAN_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          return await fetch(request);
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  // Cache Google Fonts stylesheets & font files for offline Arabic/UI typography
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const clone = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // Skip other cross-origin requests except Firebase/Google APIs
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

  // Manifest & app icons: network first so updated branding/icons refresh cleanly, with offline cache fallback
  if (
    url.origin === location.origin &&
    (url.pathname === "/manifest.json" ||
      url.pathname.startsWith("/icon-") ||
      url.pathname === "/apple-touch-icon.png" ||
      url.pathname.startsWith("/favicon."))
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // App shell navigation: network first, fallback to cached shell
  if (request.mode === "navigate") {
    if (
      url.pathname === "/privacy-policypolicy" ||
      url.pathname === "/privacy-policy" ||
      url.pathname === "/privacy-policy.html" ||
      url.pathname === "/privacy"
    ) {
      return;
    }

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request).then((c) => c || caches.match("/index.html")))
    );
    return;
  }

  // Quran text and static assets: cache first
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
          if (request.destination === "document") {
            return caches.match("/index.html");
          }
          return undefined;
        });
    })
  );
});

// Local notifications created by the app can carry a same-origin route. This
// handler only focuses the app or opens that route; it is not a push handler.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const requestedUrl = (event.notification.data && event.notification.data.url) || "/";
  let target;
  try {
    target = new URL(requestedUrl, self.location.origin);
    if (target.origin !== self.location.origin) target = new URL("/", self.location.origin);
  } catch {
    target = new URL("/", self.location.origin);
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          if ("navigate" in client) client.navigate(target.href);
          return client.focus();
        }
      }
      return self.clients.openWindow(target.href);
    })
  );
});

