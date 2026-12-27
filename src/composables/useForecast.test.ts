import test from "node:test"
import assert from "node:assert/strict"
import { ref } from "vue"
import { useForecast } from "./useForecast.ts"
import type { Locale } from "../weather/i18n.ts"
import { cityKey, type CachedForecast } from "../weather/storage.ts"
import type { City, Forecast } from "../weather/types.ts"

const berlin: City = {
  id: 1,
  name: "Берлин",
  admin1: "",
  country: "Германия",
  latitude: 52.52,
  longitude: 13.41,
  timezone: "Europe/Berlin",
}

const moscow: City = {
  id: 2,
  name: "Москва",
  admin1: "",
  country: "Россия",
  latitude: 55.75,
  longitude: 37.61,
  timezone: "Europe/Moscow",
}

function makeForecast(temp: number): Forecast {
  return {
    utcOffsetSeconds: 3600,
    hourly: [
      {
        time: "2026-12-26T12:00",
        temperature: temp,
        weatherCode: 0,
        precipitationProbability: 0,
        windSpeed: 3,
      },
    ],
    daily: [
      {
        date: "2026-12-26",
        weatherCode: 0,
        tempMax: temp,
        tempMin: temp - 4,
        precipitationProbabilityMax: 0,
      },
    ],
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

test("первый запуск без города: idle и load() не вызывает сеть", async () => {
  let fetched = 0
  const ctrl = useForecast({
    loadCity: () => null,
    fetchForecast: async () => {
      fetched++
      return makeForecast(1)
    },
  })

  assert.equal(ctrl.city.value, null)
  assert.equal(ctrl.status.value, "idle")
  assert.equal(ctrl.view.value, null)

  await ctrl.load()
  assert.equal(fetched, 0)
  assert.equal(ctrl.status.value, "idle")
})

test("SWR: мгновенно гидратируется из кэша до завершения fetch и обновляет после", async () => {
  let clock = Date.UTC(2026, 11, 26, 11, 0)
  const cachedForecast = makeForecast(2)
  const freshForecast = makeForecast(8)
  const saved: Array<{ city: City; forecast: Forecast; fetchedAt: number }> = []
  const req = deferred<Forecast>()

  const cached: CachedForecast = {
    version: 1,
    cityKey: cityKey(berlin),
    fetchedAt: clock - 5 * 60_000,
    forecast: cachedForecast,
  }

  const ctrl = useForecast({
    loadCity: () => berlin,
    loadForecast: () => cached,
    saveForecast: (c, f, ts) => {
      saved.push({ city: c, forecast: f, fetchedAt: ts })
      return true
    },
    fetchForecast: () => req.promise,
    now: () => clock,
  })

  const loadPromise = ctrl.load()

  // Сразу после старта load() кэш уже в view, но идёт фоновое обновление
  assert.equal(ctrl.status.value, "ready")
  assert.equal(ctrl.isRefreshing.value, true)
  assert.equal(ctrl.view.value?.hours[0]?.temp, "+2°")
  assert.equal(ctrl.fetchedAt.value, clock - 5 * 60_000)

  clock += 30_000
  req.resolve(freshForecast)
  await loadPromise

  assert.equal(ctrl.status.value, "ready")
  assert.equal(ctrl.isRefreshing.value, false)
  assert.equal(ctrl.refreshError.value, null)
  assert.equal(ctrl.view.value?.hours[0]?.temp, "+8°")
  assert.equal(ctrl.fetchedAt.value, clock)
  assert.equal(saved.length, 1)
  assert.equal(saved[0]?.fetchedAt, clock)
})

test("SWR: при ошибке сети кэшированный view сохраняется и выставляется refreshError", async () => {
  const clock = Date.UTC(2026, 11, 26, 11, 0)
  const cached: CachedForecast = {
    version: 1,
    cityKey: cityKey(berlin),
    fetchedAt: clock - 1000,
    forecast: makeForecast(4),
  }

  const ctrl = useForecast({
    loadCity: () => berlin,
    loadForecast: () => cached,
    fetchForecast: async () => {
      throw new Error("network down")
    },
    now: () => clock,
    isOnline: () => true,
  })

  await ctrl.load()
  assert.equal(ctrl.status.value, "ready")
  assert.equal(ctrl.isRefreshing.value, false)
  assert.equal(ctrl.refreshError.value, "network")
  assert.equal(ctrl.view.value?.hours[0]?.temp, "+4°")
})

test("без кэша ошибка запроса переводит status в error", async () => {
  const ctrl = useForecast({
    loadCity: () => berlin,
    loadForecast: () => null,
    fetchForecast: async () => {
      throw new Error("500")
    },
    now: () => Date.UTC(2026, 11, 26, 11, 0),
    isOnline: () => true,
  })

  await ctrl.load()
  assert.equal(ctrl.status.value, "error")
  assert.equal(ctrl.refreshError.value, "network")
  assert.equal(ctrl.view.value, null)
})

test("офлайн без force не ходит в сеть, с force делает запрос", async () => {
  let online = false
  let calls = 0
  const clock = Date.UTC(2026, 11, 26, 11, 0)

  const ctrl = useForecast({
    loadCity: () => berlin,
    loadForecast: () => null,
    saveForecast: () => true,
    fetchForecast: async () => {
      calls++
      return makeForecast(6)
    },
    now: () => clock,
    isOnline: () => online,
  })

  await ctrl.load()
  assert.equal(calls, 0)
  assert.equal(ctrl.status.value, "error")
  assert.equal(ctrl.refreshError.value, "offline")

  await ctrl.load(true)
  assert.equal(calls, 1)
  assert.equal(ctrl.status.value, "ready")
  assert.equal(ctrl.refreshError.value, null)
})

test("ошибка localStorage при saveCity или saveForecast выставляет storageWarning", async () => {
  const ctrl = useForecast({
    loadCity: () => null,
    saveCity: () => false,
    loadForecast: () => null,
    saveForecast: () => true,
    fetchForecast: async () => makeForecast(3),
    now: () => Date.UTC(2026, 11, 26, 11, 0),
  })

  await ctrl.selectCity(berlin)
  assert.equal(ctrl.storageWarning.value, true)

  const ctrl2 = useForecast({
    loadCity: () => berlin,
    loadForecast: () => null,
    saveForecast: () => false,
    fetchForecast: async () => makeForecast(3),
    now: () => Date.UTC(2026, 11, 26, 11, 0),
  })

  await ctrl2.load()
  assert.equal(ctrl2.storageWarning.value, true)
})

test("гонка запросов: устаревший запрос при selectCity и dispose игнорируется", async () => {
  const d1 = deferred<Forecast>()
  const d2 = deferred<Forecast>()
  const signals: AbortSignal[] = []
  let idx = 0

  const ctrl = useForecast({
    loadCity: () => berlin,
    loadForecast: () => null,
    saveCity: () => true,
    saveForecast: () => true,
    fetchForecast: (_city, signal) => {
      if (signal) signals.push(signal)
      return idx++ === 0 ? d1.promise : d2.promise
    },
    now: () => Date.UTC(2026, 11, 26, 8, 0),
  })

  const p1 = ctrl.load()
  const p2 = ctrl.selectCity(moscow)

  assert.equal(signals[0]?.aborted, true)
  assert.equal(signals[1]?.aborted, false)

  // Старый ответ для Берлина приходит позже, но должен быть проигнорирован
  d1.resolve(makeForecast(-10))
  await p1
  assert.equal(ctrl.city.value?.name, "Москва")
  assert.equal(ctrl.forecast.value, null)
  assert.equal(ctrl.isRefreshing.value, true)

  d2.resolve(makeForecast(5))
  await p2
  assert.equal(ctrl.view.value?.hours[0]?.temp, "+5°")
  assert.equal(ctrl.isRefreshing.value, false)

  // dispose отменяет активный запрос и сбрасывает isRefreshing
  const d3 = deferred<Forecast>()
  const ctrl2 = useForecast({
    loadCity: () => berlin,
    loadForecast: () => null,
    fetchForecast: (_city, signal) => {
      if (signal) signals.push(signal)
      return d3.promise
    },
    now: () => Date.UTC(2026, 11, 26, 11, 0),
  })

  const p3 = ctrl2.load()
  ctrl2.dispose()
  assert.equal(ctrl2.isRefreshing.value, false)
  assert.equal(signals[2]?.aborted, true)
  d3.resolve(makeForecast(99))
  await p3
  assert.equal(ctrl2.forecast.value, null)
})

test("refreshIfStale обновляет только по истечении maxAgeMs, updateNow сдвигает view", async () => {
  let clock = Date.UTC(2026, 11, 26, 10, 0)
  let calls = 0
  const forecastTwoHours: Forecast = {
    utcOffsetSeconds: 3600,
    hourly: [
      { time: "2026-12-26T11:00", temperature: 1, weatherCode: 0, precipitationProbability: 0, windSpeed: 2 },
      { time: "2026-12-26T12:00", temperature: 4, weatherCode: 0, precipitationProbability: 0, windSpeed: 2 },
    ],
    daily: [],
  }

  const ctrl = useForecast({
    loadCity: () => berlin,
    loadForecast: () => null,
    saveForecast: () => true,
    fetchForecast: async () => {
      calls++
      return forecastTwoHours
    },
    now: () => clock,
  })

  await ctrl.load()
  assert.equal(calls, 1)
  assert.equal(ctrl.view.value?.hours.length, 2)

  // Прошло 5 минут (< 10 мин) — не обновляем
  clock = Date.UTC(2026, 11, 26, 10, 5)
  await ctrl.refreshIfStale(10 * 60_000)
  assert.equal(calls, 1)

  // Двигаем время на 12:05 по Берлину (11:05 UTC, прошло > 10 мин)
  clock = Date.UTC(2026, 11, 26, 11, 5)
  ctrl.updateNow()
  assert.equal(ctrl.view.value?.hours.length, 1)
  assert.equal(ctrl.view.value?.hours[0]?.time, "12:00")

  await ctrl.refreshIfStale(10 * 60_000)
  assert.equal(calls, 2)
})

test("refreshIfStale повторяет запрос при наличии refreshError даже при свежем кэше", async () => {
  const clock = Date.UTC(2026, 11, 26, 10, 0)
  let online = false
  let calls = 0

  const cached: CachedForecast = {
    version: 1,
    cityKey: cityKey(berlin),
    fetchedAt: clock - 60_000,
    forecast: makeForecast(2),
  }

  const ctrl = useForecast({
    loadCity: () => berlin,
    loadForecast: () => cached,
    saveForecast: () => true,
    fetchForecast: async () => {
      calls++
      return makeForecast(7)
    },
    now: () => clock,
    isOnline: () => online,
  })

  await ctrl.load()
  assert.equal(calls, 0)
  assert.equal(ctrl.refreshError.value, "offline")

  online = true
  await ctrl.refreshIfStale(10 * 60_000)
  assert.equal(calls, 1)
  assert.equal(ctrl.refreshError.value, null)
  assert.equal(ctrl.view.value?.hours[0]?.temp, "+7°")
})

test("переключение locale мгновенно пересобирает view из кэша без запроса в сеть", async () => {
  const clock = Date.UTC(2026, 11, 26, 11, 0)
  let calls = 0
  const locale = ref<Locale>("en")
  const cached: CachedForecast = {
    version: 1,
    cityKey: cityKey(berlin),
    fetchedAt: clock - 1000,
    forecast: makeForecast(4),
  }

  const ctrl = useForecast({
    locale,
    loadCity: () => berlin,
    loadForecast: () => cached,
    fetchForecast: async () => {
      calls++
      throw new Error("offline")
    },
    now: () => clock,
    isOnline: () => false,
  })

  await ctrl.load()
  assert.equal(calls, 0)
  assert.equal(ctrl.refreshError.value, "offline")
  assert.equal(ctrl.fetchedAt.value, clock - 1000)
  assert.equal(ctrl.view.value?.hours[0]?.label, "clear")
  assert.equal(ctrl.view.value?.week[0]?.dateLabel, "Sat 26 Dec")

  locale.value = "ru"
  assert.equal(calls, 0)
  assert.equal(ctrl.refreshError.value, "offline")
  assert.equal(ctrl.fetchedAt.value, clock - 1000)
  assert.equal(ctrl.view.value?.hours[0]?.label, "ясно")
  assert.equal(ctrl.view.value?.week[0]?.dateLabel, "сб 26 дек")
})
