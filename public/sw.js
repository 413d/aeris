const CACHE = "aeris-v1"

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(["./", "./manifest.webmanifest", "./favicon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"]),
    ),
  )
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

async function cacheToo(request, response) {
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === "navigate") {
    // страница: сначала сеть, без сети — из кэша
    event.respondWith(
      fetch(request)
        .then((response) => cacheToo(request, response))
        .catch(() => caches.match(request, { ignoreSearch: true })),
    )
    return
  }
  // файлы приложения: из кэша, при первом запросе — из сети и в кэш
  event.respondWith(
    caches.match(request).then((hit) => hit || fetch(request).then((response) => cacheToo(request, response))),
  )
})
