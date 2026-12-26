import test from "node:test"
import assert from "node:assert/strict"
import { CITY_KEY, cityLabel, loadCity, saveCity } from "./storage.ts"
import type { City } from "./types.ts"

function memoryStorage(): { storage: Storage; map: Map<string, string> } {
  const map = new Map<string, string>()
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) } as unknown as Storage
  return { storage, map }
}

const spb: City = { name: "Санкт-Петербург", admin1: "Санкт-Петербург", country: "Россия", latitude: 59.93863, longitude: 30.31413, timezone: "Europe/Moscow" }

test("город сохраняется и читается", () => {
  const { storage } = memoryStorage()
  saveCity(spb, storage)
  assert.deepEqual(loadCity(storage), spb)
})

test("ошибка сохранения не выбрасывает исключение", () => {
  const throwingStorage = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError")
    },
  } as unknown as Storage
  assert.doesNotThrow(() => saveCity(spb, throwingStorage))
})

test("повреждённая запись — это первый запуск", () => {
  const { storage, map } = memoryStorage()
  assert.equal(loadCity(storage), null)
  map.set(CITY_KEY, "{не json")
  assert.equal(loadCity(storage), null)
  map.set(CITY_KEY, JSON.stringify({ name: 5 }))
  assert.equal(loadCity(storage), null)
})

test("подпись города: название, регион, страна, без пустых частей", () => {
  assert.equal(cityLabel(spb), "Санкт-Петербург, Санкт-Петербург, Россия")
  assert.equal(cityLabel({ ...spb, admin1: "" }), "Санкт-Петербург, Россия")
})
