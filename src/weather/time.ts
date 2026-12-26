import type { HourPoint } from "./types.ts"

export interface CityTime {
  date: string
  hour: number
}

export function cityTime(now: number, utcOffsetSeconds: number): CityTime {
  const d = new Date(now + utcOffsetSeconds * 1000)
  return {
    date: d.toISOString().slice(0, 10),
    hour: d.getUTCHours(),
  }
}

export function shiftDate(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z")
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function hourIndex(hourly: HourPoint[], date: string, hour: number): number {
  const pad = String(hour).padStart(2, "0")
  const target = `${date}T${pad}:00`
  return hourly.findIndex((h) => h.time === target)
}
