const CACHE_PREFIX = "mai-atmo-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const scopeUrl = new URL("./", self.registration.scope);
const indexUrl = new URL("./", scopeUrl).href;
const dataUrl = new URL("data/houses.json", scopeUrl).href;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(indexUrl, { cache: "reload" });
    if (!response.ok) {
      throw new Error(`No se pudo precargar MAI ATMO (${response.status})`);
    }
    const html = await response.clone().text();
    await cache.put(indexUrl, response);
    const assetUrls = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
      .map((match) => new URL(match[1], indexUrl))
      .filter((url) => url.origin === self.location.origin)
      .map((url) => url.href);
    await cache.addAll([...new Set([
      dataUrl,
      new URL("manifest.webmanifest", scopeUrl).href,
      new URL("icons/icon-192.png", scopeUrl).href,
      new URL("icons/icon-512.png", scopeUrl).href,
      ...assetUrls,
    ])]);
  })());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === "navigate") {
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(indexUrl, response.clone());
        }
        return response;
      } catch {
        return (await cache.match(indexUrl)) || (await cache.match(request)) || Response.error();
      }
    }
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    try {
      const response = await fetch(request);
      if (response.ok) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return (await cache.match(request)) || Response.error();
    }
  })());
});
