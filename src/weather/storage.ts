import { parseCity, type City } from "./types.ts"

export const CITY_KEY = "aeris.city"

export function loadCity(storage: Storage = localStorage): City | null {
  try {
    const raw = storage.getItem(CITY_KEY)
    if (!raw) return null
    return parseCity(JSON.parse(raw))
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
