const CACHE = "aeris-dev"
const PRECACHE_URLS = [
  "./",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
]

async function cachePut(key, response, cacheStorage = caches, cacheName = CACHE) {
  if (response.ok && (response.type === "basic" || response.type === "default")) {
    const cache = await cacheStorage.open(cacheName)
    await cache.put(key, response.clone())
  }
  return response
}

async function precacheAll(cacheStorage, cacheName, urls, fetchFn) {
  const cache = await cacheStorage.open(cacheName)
  const rootUrl = urls.find((url) => url === "./")
  const otherUrls = urls.filter((url) => url !== "./")

  if (rootUrl) {
    const rootRes = await fetchFn(rootUrl, { cache: "reload" })
    if (!rootRes.ok) {
      throw new Error(`Failed to precache ${rootUrl}: ${rootRes.status}`)
    }
    await cache.put(rootUrl, rootRes)
  }

  if (otherUrls.length > 0) {
    await Promise.allSettled(
      otherUrls.map(async (url) => {
        const res = await fetchFn(url, { cache: "reload" })
        if (res.ok) {
          await cache.put(url, res)
        }
      }),
    )
  }
}

async function activateCleanup(cacheStorage, cacheName, clients) {
  const keys = await cacheStorage.keys()
  await Promise.all(keys.filter((key) => key !== cacheName).map((key) => cacheStorage.delete(key)))
  await clients.claim()
}

async function cacheMatch(key, cacheStorage = caches, cacheName = CACHE) {
  const cache = await cacheStorage.open(cacheName)
  return cache.match(key, { ignoreVary: true })
}

function handleFetch(request, deps = {}) {
  const cacheStorage = deps.cacheStorage ?? caches
  const cacheName = deps.cacheName ?? CACHE
  const fetchFn = deps.fetchFn ?? fetch
  const origin = deps.origin ?? self.location.origin

  if (request.method !== "GET" || new URL(request.url).origin !== origin) {
    return null
  }

  if (request.mode === "navigate") {
    return fetchFn(request)
      .then((res) =>
        res.ok
          ? cachePut("./", res, cacheStorage, cacheName)
          : cacheMatch("./", cacheStorage, cacheName).then((c) => c || res),
      )
      .catch(() =>
        cacheMatch("./", cacheStorage, cacheName).then(
          (c) =>
            c ||
            new Response("Offline", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            }),
        ),
      )
  }

  // ignoreVary: скрипты браузер запрашивает с заголовком Origin, а ответ сервера зависит от него (Vary: Origin)
  return cacheMatch(request, cacheStorage, cacheName).then(
    (hit) => hit || fetchFn(request).then((res) => cachePut(request, res, cacheStorage, cacheName)),
  )
}

function handleMessage(data, skipWaiting) {
  if (data && data.type === "SKIP_WAITING") {
    return skipWaiting()
  }
}

if (typeof self !== "undefined" && typeof self.addEventListener === "function") {
  self.addEventListener("install", (event) => {
    event.waitUntil(precacheAll(caches, CACHE, PRECACHE_URLS, fetch))
  })

  self.addEventListener("activate", (event) => {
    event.waitUntil(activateCleanup(caches, CACHE, self.clients))
  })

  self.addEventListener("fetch", (event) => {
    const responsePromise = handleFetch(event.request)
    if (responsePromise) {
      event.respondWith(responsePromise)
    }
  })

  self.addEventListener("message", (event) => {
    handleMessage(event.data, () => self.skipWaiting())
  })
}
