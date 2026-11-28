/*
 * KaamGawah — Bolti Passbook: Minimal Versioned App-Shell Service Worker
 *
 * Strict safety guarantees:
 * - Caches static shell assets (/ and /assets/* and /manifest.webmanifest) only.
 * - NEVER intercepts, caches, or replays /api/* routes or ledger mutations.
 * - Cleans prior shell caches on activate.
 */

const SHELL_CACHE_NAME = "kaamgawah-shell-v2";
const PRECACHE_URLS = ["/", "/manifest.webmanifest", "/icons/icon.svg", "/favicon.ico"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("kaamgawah-shell-") && key !== SHELL_CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Strictly never cache or replay API endpoints.
  if (url.pathname.startsWith("/api/") || url.pathname === "/api") {
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith("/assets/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/icons/icon.svg" ||
    url.pathname === "/favicon.ico";
  const isNavigation = request.mode === "navigate";

  if (!isStaticAsset && !isNavigation) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(SHELL_CACHE_NAME);

      if (isNavigation) {
        try {
          const networkResp = await fetch(request);
          if (networkResp && networkResp.ok) {
            void cache.put("/", networkResp.clone());
          }
          return networkResp;
        } catch {
          const cachedShell = await cache.match("/");
          if (cachedShell) {
            return cachedShell;
          }
          throw new Error("Offline and shell not cached");
        }
      }

      const cached = await cache.match(request);
      if (cached) {
        return cached;
      }
      const networkResp = await fetch(request);
      if (networkResp && networkResp.ok && networkResp.type === "basic") {
        void cache.put(request, networkResp.clone());
      }
      return networkResp;
    })(),
  );
});

