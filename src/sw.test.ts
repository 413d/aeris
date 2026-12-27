import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import vm from "node:vm"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const swPath = path.resolve(__dirname, "../public/sw.js")
const swSource = fs.readFileSync(swPath, "utf8")

const ORIGIN = "https://aeris.test"

interface StoredEntry {
  response: Response
  requestHeaders: Headers
}

function createMemoryCaches() {
  const stores = new Map<string, Map<string, StoredEntry>>()

  const normalizeKey = (key: string | Request): string => {
    if (typeof key === "string") return new URL(key, `${ORIGIN}/`).href
    return new URL(key.url, `${ORIGIN}/`).href
  }

  const getHeaders = (key: string | Request): Headers => {
    if (typeof key === "string") return new Headers()
    return new Headers(key.headers)
  }

  const makeCache = (map: Map<string, StoredEntry>) => ({
    async put(key: string | Request, response: Response) {
      map.set(normalizeKey(key), {
        response: response.clone(),
        requestHeaders: getHeaders(key),
      })
    },
    async match(key: string | Request, options?: { ignoreVary?: boolean }) {
      const entry = map.get(normalizeKey(key))
      if (!entry) return undefined

      const vary = entry.response.headers.get("vary")
      if (vary && !options?.ignoreVary) {
        const reqHeaders = getHeaders(key)
        for (const field of vary.split(",").map((s) => s.trim().toLowerCase())) {
          if (field && reqHeaders.get(field) !== entry.requestHeaders.get(field)) {
            return undefined
          }
        }
      }
      return entry.response.clone()
    },
  })

  return {
    stores,
    caches: {
      async open(name: string) {
        let map = stores.get(name)
        if (!map) {
          map = new Map()
          stores.set(name, map)
        }
        return makeCache(map)
      },
      async keys() {
        return [...stores.keys()]
      },
      async delete(name: string) {
        return stores.delete(name)
      },
      async match(key: string | Request, options?: { ignoreVary?: boolean }) {
        for (const map of stores.values()) {
          const hit = await makeCache(map).match(key, options)
          if (hit) return hit
        }
        return undefined
      },
    },
  }
}

function loadSw(
  fetchImpl: (input: string | Request, init?: RequestInit) => Promise<Response>,
  initialCaches?: ReturnType<typeof createMemoryCaches>,
) {
  const mem = initialCaches ?? createMemoryCaches()
  const listeners = new Map<string, Array<(event: unknown) => void>>()
  let skipWaitingCalls = 0
  let claimCalls = 0

  const selfStub = {
    location: { origin: ORIGIN },
    clients: {
      async claim() {
        claimCalls++
      },
    },
    async skipWaiting() {
      skipWaitingCalls++
    },
    addEventListener(type: string, fn: (event: unknown) => void) {
      const list = listeners.get(type) ?? []
      list.push(fn)
      listeners.set(type, list)
    },
  }

  const context = vm.createContext({
    self: selfStub,
    caches: mem.caches,
    fetch: fetchImpl,
    Response,
    Request,
    Headers,
    URL,
    Promise,
    Set,
  })

  vm.runInContext(swSource, context)

  async function dispatchExtendable(type: string, extra: Record<string, unknown> = {}) {
    const waitPromises: Promise<unknown>[] = []
    const event = {
      ...extra,
      waitUntil(p: Promise<unknown>) {
        waitPromises.push(p)
      },
    }
    for (const fn of listeners.get(type) ?? []) {
      fn(event)
    }
    await Promise.all(waitPromises)
  }

  function dispatchFetch(request: Request): { responded: boolean; promise?: Promise<Response> } {
    let promise: Promise<Response> | undefined
    const event = {
      request,
      respondWith(p: Promise<Response>) {
        promise = p
      },
    }
    for (const fn of listeners.get("fetch") ?? []) {
      fn(event)
    }
    return { responded: promise !== undefined, promise }
  }

  function dispatchMessage(data: unknown) {
    for (const fn of listeners.get("message") ?? []) {
      fn({ data })
    }
  }

  return {
    mem,
    getSkipWaitingCalls: () => skipWaitingCalls,
    getClaimCalls: () => claimCalls,
    dispatchExtendable,
    dispatchFetch,
    dispatchMessage,
  }
}

test("install: does not call skipWaiting; precaches ./ strictly and others via allSettled", async () => {
  const seenRequests: Array<{ url: string; cache?: RequestCache }> = []

  const sw = loadSw(async (input, init) => {
    const url = typeof input === "string" ? input : input.url
    seenRequests.push({ url, cache: init?.cache })
    if (url.endsWith("icon-192.png")) {
      return new Response("missing", { status: 404 })
    }
    return new Response(`body:${url}`, { status: 200 })
  })

  assert.equal(sw.getSkipWaitingCalls(), 0)

  await sw.dispatchExtendable("install")

  assert.equal(sw.getSkipWaitingCalls(), 0)
  assert.ok(seenRequests.every((r) => r.cache === "reload"))

  const devCache = await sw.mem.caches.open("aeris-dev")
  assert.equal(await (await devCache.match("./"))?.text(), "body:./")
  assert.equal(await (await devCache.match("./manifest.webmanifest"))?.text(), "body:./manifest.webmanifest")
  assert.equal(await devCache.match("./icons/icon-192.png"), undefined)
})

test("install: rejects and skips skipWaiting if ./ fails to precache", async () => {
  const sw = loadSw(async (input) => {
    const url = typeof input === "string" ? input : input.url
    if (url === "./") {
      return new Response("error", { status: 500 })
    }
    return new Response("ok", { status: 200 })
  })

  await assert.rejects(() => sw.dispatchExtendable("install"), /Failed to precache/)
  assert.equal(sw.getSkipWaitingCalls(), 0)
})

test("activate: deletes old caches and claims clients", async () => {
  const mem = createMemoryCaches()
  await mem.caches.open("aeris-old-1")
  await mem.caches.open("aeris-old-2")
  await mem.caches.open("aeris-dev")

  const sw = loadSw(async () => new Response("ok"), mem)
  await sw.dispatchExtendable("activate")

  assert.deepEqual(await mem.caches.keys(), ["aeris-dev"])
  assert.equal(sw.getClaimCalls(), 1)
})

test("fetch navigate: caches 200 response and falls back to cached ./ on network error and HTTP 503", async () => {
  let mode: "ok" | "network-error" | "http-503" = "ok"
  const sw = loadSw(async () => {
    if (mode === "network-error") throw new Error("network down")
    if (mode === "http-503") return new Response("Server Unavailable", { status: 503 })
    return new Response("<html>fresh</html>", { status: 200 })
  })

  const navReq = new Request(`${ORIGIN}/`, { headers: {} })
  Object.defineProperty(navReq, "mode", { value: "navigate" })

  // 1. Online 200: returns fresh and caches ./
  const res1 = sw.dispatchFetch(navReq)
  assert.equal(res1.responded, true)
  assert.equal(await (await res1.promise)?.text(), "<html>fresh</html>")

  // 2. Network error: falls back to cached ./
  mode = "network-error"
  const res2 = sw.dispatchFetch(navReq)
  assert.equal(res2.responded, true)
  assert.equal(await (await res2.promise)?.text(), "<html>fresh</html>")

  // 3. HTTP 503: falls back to cached ./
  mode = "http-503"
  const res3 = sw.dispatchFetch(navReq)
  assert.equal(res3.responded, true)
  assert.equal(await (await res3.promise)?.text(), "<html>fresh</html>")
})

test("fetch navigate: returns Offline 503 or upstream 503 when cache is empty", async () => {
  let mode: "network-error" | "http-503" = "network-error"
  const sw = loadSw(async () => {
    if (mode === "network-error") throw new Error("offline")
    return new Response("upstream 503", { status: 503 })
  })

  const navReq = new Request(`${ORIGIN}/`)
  Object.defineProperty(navReq, "mode", { value: "navigate" })

  const netRes = await sw.dispatchFetch(navReq).promise!
  assert.equal(netRes.status, 503)
  assert.equal(netRes.headers.get("Content-Type"), "text/plain; charset=utf-8")
  assert.equal(await netRes.text(), "Offline")

  mode = "http-503"
  const httpRes = await sw.dispatchFetch(navReq).promise!
  assert.equal(httpRes.status, 503)
  assert.equal(await httpRes.text(), "upstream 503")
})

test("fetch subresource: uses ignoreVary: true so Vary: Origin entries match", async () => {
  const mem = createMemoryCaches()
  const cache = await mem.caches.open("aeris-dev")
  await cache.put(
    new Request(`${ORIGIN}/assets/index-abc.js`),
    new Response("console.log('cached')", {
      status: 200,
      headers: { Vary: "Origin" },
    }),
  )

  let networkCalled = false
  const sw = loadSw(async () => {
    networkCalled = true
    return new Response("console.log('network')", { status: 200 })
  }, mem)

  const assetReq = new Request(`${ORIGIN}/assets/index-abc.js`, {
    headers: { Origin: ORIGIN },
  })
  const res = await sw.dispatchFetch(assetReq).promise!
  assert.equal(networkCalled, false)
  assert.equal(await res.text(), "console.log('cached')")
})

test("fetch: bypasses cross-origin and non-GET requests", async () => {
  const sw = loadSw(async () => new Response("ok"))

  const crossOrigin = new Request("https://api.open-meteo.com/v1/forecast")
  assert.equal(sw.dispatchFetch(crossOrigin).responded, false)

  const postSameOrigin = new Request(`${ORIGIN}/api`, { method: "POST" })
  assert.equal(sw.dispatchFetch(postSameOrigin).responded, false)
})

test("fetch: scopes lookups to active CACHE and ignores waiting version cache", async () => {
  const mem = createMemoryCaches()
  const nextCache = await mem.caches.open("aeris-next")
  await nextCache.put(new Request(`${ORIGIN}/assets/index-new.js`), new Response("new-version"))

  let fetchedUrl = ""
  const sw = loadSw(async (input) => {
    fetchedUrl = typeof input === "string" ? input : input.url
    return new Response("from-network", { status: 200 })
  }, mem)

  const res = await sw.dispatchFetch(new Request(`${ORIGIN}/assets/index-new.js`)).promise!
  assert.equal(fetchedUrl, `${ORIGIN}/assets/index-new.js`)
  assert.equal(await res.text(), "from-network")
})

test("message: SKIP_WAITING triggers self.skipWaiting()", async () => {
  const sw = loadSw(async () => new Response("ok"))
  assert.equal(sw.getSkipWaitingCalls(), 0)
  sw.dispatchMessage({ type: "SKIP_WAITING" })
  assert.equal(sw.getSkipWaitingCalls(), 1)
})
