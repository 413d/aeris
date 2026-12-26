export interface City {
  name: string
  admin1: string
  country: string
  latitude: number
  longitude: number
  timezone: string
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
