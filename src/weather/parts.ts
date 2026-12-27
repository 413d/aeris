import { dominantKind, skyKind, type SkyKind } from "./codes.ts"
import { formatDelta, formatTemp, type Delta } from "./format.ts"
import { selectHoursInWindow, shiftDate } from "./time.ts"
import type { Forecast, HourPoint } from "./types.ts"

export type PartName = "утро" | "день" | "вечер" | "ночь"

export interface PartView {
  name: PartName
  temp: string | null
  kind: SkyKind | null
  delta: Delta | null
}

type DayOffset = -1 | 0 | 1

interface PartSpec {
  name: PartName
  targetDayOffset: DayOffset
  compareDayOffset: DayOffset
  fromHour: number
  toHour: number
}

const PART_SPECS: readonly PartSpec[] = [
  { name: "утро", targetDayOffset: 0, compareDayOffset: -1, fromHour: 6, toHour: 12 },
  { name: "день", targetDayOffset: 0, compareDayOffset: -1, fromHour: 12, toHour: 18 },
  { name: "вечер", targetDayOffset: 0, compareDayOffset: -1, fromHour: 18, toHour: 24 },
  { name: "ночь", targetDayOffset: 1, compareDayOffset: 0, fromHour: 0, toHour: 6 },
]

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
  const dates: Record<DayOffset, string> = {
    [-1]: shiftDate(today, -1),
    0: today,
    1: shiftDate(today, 1),
  }

  return PART_SPECS.map((spec) => {
    const targetHours = selectHoursInWindow(forecast.hourly, dates[spec.targetDayOffset], spec.fromHour, spec.toHour)
    const compareHours = selectHoursInWindow(forecast.hourly, dates[spec.compareDayOffset], spec.fromHour, spec.toHour)

    const targetMean = meanTemp(targetHours)
    const compareMean = meanTemp(compareHours)

    const temp = targetMean !== null ? formatTemp(targetMean) : null
    const delta = targetMean !== null && compareMean !== null ? formatDelta(targetMean - compareMean) : null

    const kinds = targetHours
      .filter((h) => h.weatherCode !== null)
      .map((h) => skyKind(h.weatherCode))
    const kind = kinds.length > 0 ? dominantKind(kinds) : null

    return { name: spec.name, temp, kind, delta }
  })
}
