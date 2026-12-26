const CACHE = "aeris-v2"
const SHELL = [
  "./",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await cache.addAll(SHELL)
      const html = await (await cache.match("./")).text()
      const assets = html.match(/\.\/assets\/[^"'\s>]+/g) || []
      if (assets.length) await cache.addAll([...new Set(assets)])
    }),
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

async function cachePut(key, response) {
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE)
    await cache.put(key, response.clone())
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
        .then((response) => cachePut("./", response))
        .catch(() => caches.match("./")),
    )
    return
  }
  // файлы приложения: из кэша, при первом запросе — из сети и в кэш
  // ignoreVary: скрипты браузер запрашивает с заголовком Origin, а ответ сервера зависит от него (vary: Origin),
  // иначе запись, сделанная при установке, не находится и без сети файл не открывается
  event.respondWith(
    caches
      .match(request, { ignoreVary: true })
      .then((hit) => hit || fetch(request).then((response) => cachePut(request, response))),
  )
})
