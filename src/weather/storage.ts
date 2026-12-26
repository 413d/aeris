import type { City } from "./types.ts"

export const CITY_KEY = "aeris.city"

export function loadCity(storage: Storage = localStorage): City | null {
  try {
    const raw = storage.getItem(CITY_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data !== "object") return null
    if (typeof data.name !== "string" || !data.name) return null
    if (typeof data.latitude !== "number" || !Number.isFinite(data.latitude)) return null
    if (typeof data.longitude !== "number" || !Number.isFinite(data.longitude)) return null
    return {
      name: data.name,
      admin1: typeof data.admin1 === "string" ? data.admin1 : "",
      country: typeof data.country === "string" ? data.country : "",
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: typeof data.timezone === "string" ? data.timezone : "",
    }
  } catch {
    return null
  }
}

export function saveCity(city: City, storage: Storage = localStorage): void {
  try {
    storage.setItem(CITY_KEY, JSON.stringify(city))
  } catch {
    /* вывод в консоль не нужен */
  }
}

export function cityLabel(city: City): string {
  return [city.name, city.admin1, city.country].filter(Boolean).join(", ")
}
