import type { City, DayPoint, Forecast, HourPoint } from "./types.ts"

export async function fetchForecast(
  city: City,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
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
  const res = await fetchImpl(`https://api.open-meteo.com/v1/forecast?${params}`, signal ? { signal } : undefined)
  if (!res.ok) {
    throw new Error(`forecast request failed with status ${res.status}`)
  }

  const data = await res.json()
  if (!Array.isArray(data?.hourly?.time) || !Array.isArray(data?.daily?.time)) {
    throw new Error("invalid forecast response: missing hourly or daily time array")
  }

  const hourly: HourPoint[] = data.hourly.time.map((time: string, i: number) => ({
    time,
    temperature: data.hourly.temperature_2m?.[i] ?? null,
    weatherCode: data.hourly.weather_code?.[i] ?? null,
    precipitationProbability: data.hourly.precipitation_probability?.[i] ?? null,
    windSpeed: data.hourly.wind_speed_10m?.[i] ?? null,
  }))

  const daily: DayPoint[] = data.daily.time.map((date: string, i: number) => ({
    date,
    weatherCode: data.daily.weather_code?.[i] ?? null,
    tempMax: data.daily.temperature_2m_max?.[i] ?? null,
    tempMin: data.daily.temperature_2m_min?.[i] ?? null,
    precipitationProbabilityMax: data.daily.precipitation_probability_max?.[i] ?? null,
  }))

  return {
    utcOffsetSeconds: data.utc_offset_seconds ?? 0,
    hourly,
    daily,
  }
}

export async function searchCities(
  query: string,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<City[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  const params = new URLSearchParams({
    name: trimmed,
    count: "6",
    language: "ru",
    format: "json",
  })
  const res = await fetchImpl(`https://geocoding-api.open-meteo.com/v1/search?${params}`, signal ? { signal } : undefined)
  if (!res.ok) {
    throw new Error(`search request failed with status ${res.status}`)
  }

  const data = await res.json()
  if (!Array.isArray(data?.results)) return []

  return data.results
    .filter(
      (item: unknown): item is Record<string, unknown> =>
        item !== null &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).latitude === "number" &&
        typeof (item as Record<string, unknown>).longitude === "number",
    )
    .map((item: Record<string, unknown>) => ({
      name: typeof item.name === "string" ? item.name : "",
      admin1: typeof item.admin1 === "string" ? item.admin1 : "",
      country: typeof item.country === "string" ? item.country : "",
      latitude: item.latitude as number,
      longitude: item.longitude as number,
      timezone: typeof item.timezone === "string" ? item.timezone : "",
    }))
}
