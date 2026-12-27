import test from "node:test"
import assert from "node:assert/strict"
import {
  CITY_KEY,
  FORECAST_KEY,
  LOCALE_KEY,
  cityKey,
  cityLabel,
  loadCity,
  loadForecast,
  loadLocale,
  saveCity,
  saveForecast,
  saveLocale,
} from "./storage.ts"
import type { City, Forecast } from "./types.ts"

function memoryStorage(): { storage: Storage; map: Map<string, string> } {
  const map = new Map<string, string>()
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  } as unknown as Storage
  return { storage, map }
}

const spb: City = {
  name: "Санкт-Петербург",
  admin1: "Санкт-Петербург",
  country: "Россия",
  latitude: 59.93863,
  longitude: 30.31413,
  timezone: "Europe/Moscow",
}

const berlin: City = {
  id: 2950159,
  name: "Берлин",
  admin1: "Берлин",
  country: "Германия",
  latitude: 52.52,
  longitude: 13.41,
  timezone: "Europe/Berlin",
}

const sampleForecast: Forecast = {
  utcOffsetSeconds: 10800,
  hourly: [
    { time: "2026-12-26T12:00", temperature: 2, weatherCode: 3, precipitationProbability: 10, windSpeed: 4 },
  ],
  daily: [
    { date: "2026-12-26", weatherCode: 3, tempMax: 3, tempMin: -1, precipitationProbabilityMax: 15 },
  ],
}

test("город сохраняется и читается, saveCity возвращает true", () => {
  const { storage } = memoryStorage()
  assert.equal(saveCity(spb, storage), true)
  assert.deepEqual(loadCity(storage), spb)
})

test("ошибка сохранения не выбрасывает исключение и возвращает false", () => {
  const throwingStorage = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError")
    },
  } as unknown as Storage
  assert.equal(saveCity(spb, throwingStorage), false)
  assert.equal(saveForecast(spb, sampleForecast, 1000, throwingStorage), false)
})

test("повреждённая запись — это первый запуск", () => {
  const { storage, map } = memoryStorage()
  assert.equal(loadCity(storage), null)
  map.set(CITY_KEY, "{не json")
  assert.equal(loadCity(storage), null)
  map.set(CITY_KEY, JSON.stringify({ name: 5 }))
  assert.equal(loadCity(storage), null)
})

test("подпись города: дедупликация повторяющихся и пустых частей", () => {
  assert.equal(cityLabel(spb), "Санкт-Петербург, Россия")
  assert.equal(cityLabel({ ...spb, admin1: "" }), "Санкт-Петербург, Россия")
  assert.equal(cityLabel({ ...spb, admin1: "Ленинградская область" }), "Санкт-Петербург, Ленинградская область, Россия")
  assert.equal(cityLabel({ ...spb, admin1: "", country: "Санкт-Петербург" }), "Санкт-Петербург")
})

test("cityKey использует id при наличии, иначе координаты", () => {
  assert.equal(cityKey(berlin), "id:2950159")
  assert.equal(cityKey(spb), "59.9386,30.3141")
})

test("кэш прогноза: сохранение, чтение, несовпадение города, версии и повреждение", () => {
  const { storage, map } = memoryStorage()
  assert.equal(loadForecast(spb, storage), null)

  assert.equal(saveForecast(spb, sampleForecast, 12345, storage), true)
  assert.deepEqual(loadForecast(spb, storage), {
    version: 1,
    cityKey: cityKey(spb),
    fetchedAt: 12345,
    forecast: sampleForecast,
  })

  // другой город — кэш не подходит
  assert.equal(loadForecast(berlin, storage), null)

  // неверная версия
  map.set(FORECAST_KEY, JSON.stringify({ version: 2, cityKey: cityKey(spb), fetchedAt: 12345, forecast: sampleForecast }))
  assert.equal(loadForecast(spb, storage), null)

  // битый JSON
  map.set(FORECAST_KEY, "{broken")
  assert.equal(loadForecast(spb, storage), null)

  // битый прогноз внутри кэша
  map.set(
    FORECAST_KEY,
    JSON.stringify({ version: 1, cityKey: cityKey(spb), fetchedAt: 12345, forecast: { utcOffsetSeconds: "bad" } }),
  )
  assert.equal(loadForecast(spb, storage), null)
})

test("локаль сохраняется, валидируется и безопасно откатывается при повреждении или ошибке", () => {
  const { storage, map } = memoryStorage()
  assert.equal(loadLocale(storage), null)

  assert.equal(saveLocale("en", storage), true)
  assert.equal(loadLocale(storage), "en")

  assert.equal(saveLocale("ru", storage), true)
  assert.equal(loadLocale(storage), "ru")

  map.set(LOCALE_KEY, "fr")
  assert.equal(loadLocale(storage), null)
  map.set(LOCALE_KEY, "")
  assert.equal(loadLocale(storage), null)
  map.set(LOCALE_KEY, "{broken")
  assert.equal(loadLocale(storage), null)

  const throwingStorage = {
    getItem: () => {
      throw new Error("SecurityError")
    },
    setItem: () => {
      throw new Error("QuotaExceededError")
    },
  } as unknown as Storage
  assert.equal(loadLocale(throwingStorage), null)
  assert.equal(saveLocale("en", throwingStorage), false)
})

test("ошибка доступа к геттеру globalThis.localStorage не выбрасывает исключение", () => {
  const originalDesc = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("SecurityError: localStorage disabled")
    },
  })
  try {
    assert.equal(loadLocale(), null)
    assert.equal(saveLocale("ru"), false)
    assert.equal(loadCity(), null)
    assert.equal(saveCity(spb), false)
    assert.equal(loadForecast(spb), null)
    assert.equal(saveForecast(spb, sampleForecast, 1000), false)
  } finally {
    if (originalDesc) {
      Object.defineProperty(globalThis, "localStorage", originalDesc)
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage
    }
  }
})
