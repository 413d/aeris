import { parseCity, parseForecast, type City, type Forecast } from "./types.ts"

export const CITY_KEY = "aeris.city"
export const FORECAST_KEY = "aeris.forecast"

export interface CachedForecast {
  version: 1
  cityKey: string
  fetchedAt: number
  forecast: Forecast
}

export function cityKey(city: City): string {
  if (city.id !== undefined && Number.isFinite(city.id)) {
    return `id:${city.id}`
  }
  const lat = (city.latitude || 0).toFixed(4)
  const lon = (city.longitude || 0).toFixed(4)
  return `${lat},${lon}`
}

export function loadCity(storage: Storage = localStorage): City | null {
  try {
    const raw = storage.getItem(CITY_KEY)
    if (!raw) return null
    return parseCity(JSON.parse(raw))
  } catch {
    return null
  }
}

export function saveCity(city: City, storage: Storage = localStorage): boolean {
  try {
    storage.setItem(CITY_KEY, JSON.stringify(city))
    return true
  } catch {
    return false
  }
}

export function loadForecast(city: City, storage: Storage = localStorage): CachedForecast | null {
  try {
    const raw = storage.getItem(FORECAST_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null
    const d = parsed as Record<string, unknown>
    if (d.version !== 1) return null
    if (typeof d.cityKey !== "string" || d.cityKey !== cityKey(city)) return null
    if (typeof d.fetchedAt !== "number" || !Number.isFinite(d.fetchedAt)) return null
    const forecast = parseForecast(d.forecast)
    if (!forecast) return null
    return {
      version: 1,
      cityKey: d.cityKey,
      fetchedAt: d.fetchedAt,
      forecast,
    }
  } catch {
    return null
  }
}

export function saveForecast(
  city: City,
  forecast: Forecast,
  fetchedAt: number,
  storage: Storage = localStorage,
): boolean {
  try {
    const payload: CachedForecast = {
      version: 1,
      cityKey: cityKey(city),
      fetchedAt,
      forecast,
    }
    storage.setItem(FORECAST_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

export function cityLabel(city: City): string {
  const parts: string[] = []
  for (const raw of [city.name, city.admin1, city.country]) {
    const part = raw.trim()
    if (part && !parts.includes(part)) {
      parts.push(part)
    }
  }
  return parts.join(", ")
}
