export interface City {
  name: string
  admin1: string
  country: string
  latitude: number
  longitude: number
  timezone: string
}

export function parseCity(raw: unknown): City | null {
  if (!raw || typeof raw !== "object") return null
  const d = raw as Record<string, unknown>
  if (typeof d.name !== "string" || !d.name) return null
  if (typeof d.latitude !== "number" || !Number.isFinite(d.latitude)) return null
  if (typeof d.longitude !== "number" || !Number.isFinite(d.longitude)) return null
  return {
    name: d.name,
    admin1: typeof d.admin1 === "string" ? d.admin1 : "",
    country: typeof d.country === "string" ? d.country : "",
    latitude: d.latitude,
    longitude: d.longitude,
    timezone: typeof d.timezone === "string" ? d.timezone : "",
  }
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
