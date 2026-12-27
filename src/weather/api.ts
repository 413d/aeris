import { DEFAULT_LOCALE, type Locale } from "./i18n.ts"
import { parseCity, parseForecast, type City, type Forecast } from "./types.ts"

const FORECAST_TIMEOUT_MS = 10_000
const SEARCH_TIMEOUT_MS = 8_000

async function fetchJson(
  url: string,
  signal: AbortSignal | undefined,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal
  combinedSignal.throwIfAborted()

  let onAbort: (() => void) | undefined
  const abortPromise = new Promise<never>((_, reject) => {
    onAbort = () => reject(combinedSignal.reason)
    combinedSignal.addEventListener("abort", onAbort, { once: true })
  })

  try {
    return await Promise.race([
      (async () => {
        const res = await fetchImpl(url, { signal: combinedSignal })
        if (!res.ok) {
          throw new Error(`request failed with status ${res.status}`)
        }
        return await res.json()
      })(),
      abortPromise,
    ])
  } finally {
    if (onAbort) {
      combinedSignal.removeEventListener("abort", onAbort)
    }
  }
}

export async function fetchForecast(
  city: City,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = FORECAST_TIMEOUT_MS,
): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    hourly: "temperature_2m,weather_code,precipitation_probability,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    past_days: "1",
    forecast_days: "7",
    timezone: "auto",
    wind_speed_unit: "ms",
  })

  const data = await fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`, signal, timeoutMs, fetchImpl)
  const forecast = parseForecast(data)
  if (!forecast) {
    throw new Error("invalid forecast response")
  }
  return forecast
}

export async function searchCities(
  query: string,
  signal?: AbortSignal,
  locale: Locale = DEFAULT_LOCALE,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = SEARCH_TIMEOUT_MS,
): Promise<City[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  const params = new URLSearchParams({
    name: trimmed,
    count: "6",
    language: locale,
    format: "json",
  })

  const data = await fetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?${params}`,
    signal,
    timeoutMs,
    fetchImpl,
  )
  if (!data || typeof data !== "object" || !Array.isArray((data as { results?: unknown }).results)) {
    return []
  }

  const cities: City[] = []
  for (const item of (data as { results: unknown[] }).results) {
    const city = parseCity(item)
    if (city) cities.push(city)
  }
  return cities
}
