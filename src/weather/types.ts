export interface City {
  id?: number
  name: string
  admin1: string
  country: string
  latitude: number
  longitude: number
  timezone: string
}

export function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === "string")
}

export function parseCity(raw: unknown): City | null {
  if (!isRecord(raw)) return null
  if (typeof raw.name !== "string") return null
  const name = raw.name.trim()
  if (!name) return null
  if (typeof raw.latitude !== "number" || !Number.isFinite(raw.latitude) || raw.latitude < -90 || raw.latitude > 90) {
    return null
  }
  if (
    typeof raw.longitude !== "number" ||
    !Number.isFinite(raw.longitude) ||
    raw.longitude < -180 ||
    raw.longitude > 180
  ) {
    return null
  }
  const city: City = {
    name,
    admin1: typeof raw.admin1 === "string" ? raw.admin1 : "",
    country: typeof raw.country === "string" ? raw.country : "",
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: typeof raw.timezone === "string" ? raw.timezone : "",
  }
  if (typeof raw.id === "number" && Number.isFinite(raw.id)) {
    city.id = raw.id
  }
  return city
}

export interface HourPoint {
  time: string // "2026-12-26T15:00" — время в поясе города
  temperature: number | null
  weatherCode: number | null
  precipitationProbability: number | null
  windSpeed: number | null
}

export interface DayPoint {
  date: string // "2026-12-26"
  weatherCode: number | null
  tempMax: number | null
  tempMin: number | null
  precipitationProbabilityMax: number | null
}

export interface Forecast {
  utcOffsetSeconds: number
  hourly: HourPoint[]
  daily: DayPoint[]
}

export function parseForecast(raw: unknown): Forecast | null {
  if (!isRecord(raw)) return null

  if (Array.isArray(raw.hourly) && Array.isArray(raw.daily)) {
    if (typeof raw.utcOffsetSeconds !== "number" || !Number.isFinite(raw.utcOffsetSeconds)) {
      return null
    }
    const hourly: HourPoint[] = []
    for (const item of raw.hourly) {
      if (!isRecord(item) || typeof item.time !== "string") return null
      hourly.push({
        time: item.time,
        temperature: numOrNull(item.temperature),
        weatherCode: numOrNull(item.weatherCode),
        precipitationProbability: numOrNull(item.precipitationProbability),
        windSpeed: numOrNull(item.windSpeed),
      })
    }
    const daily: DayPoint[] = []
    for (const item of raw.daily) {
      if (!isRecord(item) || typeof item.date !== "string") return null
      daily.push({
        date: item.date,
        weatherCode: numOrNull(item.weatherCode),
        tempMax: numOrNull(item.tempMax),
        tempMin: numOrNull(item.tempMin),
        precipitationProbabilityMax: numOrNull(item.precipitationProbabilityMax),
      })
    }
    return {
      utcOffsetSeconds: raw.utcOffsetSeconds,
      hourly,
      daily,
    }
  }

  if (typeof raw.utc_offset_seconds !== "number" || !Number.isFinite(raw.utc_offset_seconds)) {
    return null
  }
  if (!isRecord(raw.hourly) || !isRecord(raw.daily)) return null
  if (!isStringArray(raw.hourly.time) || !isStringArray(raw.daily.time)) return null

  const temps = Array.isArray(raw.hourly.temperature_2m) ? raw.hourly.temperature_2m : []
  const codes = Array.isArray(raw.hourly.weather_code) ? raw.hourly.weather_code : []
  const probs = Array.isArray(raw.hourly.precipitation_probability) ? raw.hourly.precipitation_probability : []
  const winds = Array.isArray(raw.hourly.wind_speed_10m) ? raw.hourly.wind_speed_10m : []

  const hourly: HourPoint[] = raw.hourly.time.map((time, i) => ({
    time,
    temperature: numOrNull(temps[i]),
    weatherCode: numOrNull(codes[i]),
    precipitationProbability: numOrNull(probs[i]),
    windSpeed: numOrNull(winds[i]),
  }))

  const dCodes = Array.isArray(raw.daily.weather_code) ? raw.daily.weather_code : []
  const dMax = Array.isArray(raw.daily.temperature_2m_max) ? raw.daily.temperature_2m_max : []
  const dMin = Array.isArray(raw.daily.temperature_2m_min) ? raw.daily.temperature_2m_min : []
  const dProb = Array.isArray(raw.daily.precipitation_probability_max)
    ? raw.daily.precipitation_probability_max
    : []

  const daily: DayPoint[] = raw.daily.time.map((date, i) => ({
    date,
    weatherCode: numOrNull(dCodes[i]),
    tempMax: numOrNull(dMax[i]),
    tempMin: numOrNull(dMin[i]),
    precipitationProbabilityMax: numOrNull(dProb[i]),
  }))

  return {
    utcOffsetSeconds: raw.utc_offset_seconds,
    hourly,
    daily,
  }
}
