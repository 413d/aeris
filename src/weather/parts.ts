import { dominantKind, skyKind, type SkyKind } from "./codes.ts"
import { formatDelta, formatTemp, type Delta } from "./format.ts"
import { shiftDate } from "./time.ts"
import type { Forecast, HourPoint } from "./types.ts"

export type PartName = "утро" | "день" | "вечер" | "ночь"

export interface PartView {
  name: PartName
  temp: string | null
  kind: SkyKind
  delta: Delta | null
}

function selectHours(hourly: HourPoint[], date: string, fromHour: number, toHour: number): HourPoint[] {
  const prefix = `${date}T`
  return hourly.filter((h) => {
    if (!h.time.startsWith(prefix)) return false
    const hour = Number(h.time.slice(prefix.length, prefix.length + 2))
    return hour >= fromHour && hour < toHour
  })
}

function meanTemp(hours: HourPoint[]): number | null {
  let sum = 0
  let count = 0
  for (const h of hours) {
    if (h.temperature !== null) {
      sum += h.temperature
      count++
    }
  }
  return count > 0 ? sum / count : null
}

export function buildParts(forecast: Forecast, today: string): PartView[] {
  const slots: Array<{
    name: PartName
    targetDate: string
    compareDate: string
    fromHour: number
    toHour: number
  }> = [
    { name: "утро", targetDate: today, compareDate: shiftDate(today, -1), fromHour: 6, toHour: 12 },
    { name: "день", targetDate: today, compareDate: shiftDate(today, -1), fromHour: 12, toHour: 18 },
    { name: "вечер", targetDate: today, compareDate: shiftDate(today, -1), fromHour: 18, toHour: 24 },
    { name: "ночь", targetDate: shiftDate(today, 1), compareDate: today, fromHour: 0, toHour: 6 },
  ]

  return slots.map((slot) => {
    const targetHours = selectHours(forecast.hourly, slot.targetDate, slot.fromHour, slot.toHour)
    const compareHours = selectHours(forecast.hourly, slot.compareDate, slot.fromHour, slot.toHour)

    const targetMean = meanTemp(targetHours)
    const compareMean = meanTemp(compareHours)

    const temp = targetMean !== null ? formatTemp(targetMean) : null
    const delta = targetMean !== null && compareMean !== null ? formatDelta(targetMean - compareMean) : null

    const kinds = targetHours
      .filter((h) => h.weatherCode !== null)
      .map((h) => skyKind(h.weatherCode))
    const kind = dominantKind(kinds)

    return { name: slot.name, temp, kind, delta }
  })
}
