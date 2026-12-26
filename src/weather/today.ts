import { skyKind, skyLabel, type SkyKind } from "./codes.ts"
import { formatDateLabel, formatHour, formatProbability, formatTemp } from "./format.ts"
import { conditionsSentence, dayVerdict, type DayVerdict } from "./headline.ts"
import { buildParts, type PartView } from "./parts.ts"
import { cityTime, hourIndex, shiftDate } from "./time.ts"
import type { Forecast, HourPoint } from "./types.ts"

export interface HourRow {
  time: string
  kind: SkyKind
  temp: string | null
  label: string
  precipitation: string | null
  current: boolean
}

export interface DayRow {
  dateLabel: string
  kind: SkyKind
  range: string | null
  precipitation: string | null
}

export interface TodayView {
  verdict: DayVerdict | null
  conditions: string
  parts: PartView[]
  hours: HourRow[]
  week: DayRow[]
}

export function buildTodayView(forecast: Forecast, now: number): TodayView {
  const { date: today, hour } = cityTime(now, forecast.utcOffsetSeconds)

  const startIndex = hourIndex(forecast.hourly, today, hour)
  const remainingHours: HourPoint[] = []
  if (startIndex !== -1) {
    for (let i = startIndex; i < forecast.hourly.length; i++) {
      const point = forecast.hourly[i]
      if (!point.time.startsWith(today)) break
      remainingHours.push(point)
    }
  }

  const hours: HourRow[] = remainingHours.map((point, index) => {
    const kind = skyKind(point.weatherCode)
    return {
      time: formatHour(point.time),
      kind,
      temp: point.temperature === null ? null : formatTemp(point.temperature),
      label: skyLabel(kind),
      precipitation: formatProbability(point.precipitationProbability),
      current: index === 0,
    }
  })

  const yesterday = shiftDate(today, -1)
  const todayEntry = forecast.daily.find((d) => d.date === today)
  const yesterdayEntry = forecast.daily.find((d) => d.date === yesterday)
  const verdict = dayVerdict(todayEntry?.tempMax ?? null, yesterdayEntry?.tempMax ?? null)

  const conditions = conditionsSentence(remainingHours)
  const parts = buildParts(forecast, today)

  const week: DayRow[] = forecast.daily
    .filter((d) => d.date >= today)
    .slice(0, 7)
    .map((entry) => ({
      dateLabel: formatDateLabel(entry.date),
      kind: skyKind(entry.weatherCode),
      range:
        entry.tempMin === null || entry.tempMax === null
          ? null
          : `${formatTemp(entry.tempMin)} … ${formatTemp(entry.tempMax)}`,
      precipitation: formatProbability(entry.precipitationProbabilityMax),
    }))

  return { verdict, conditions, parts, hours, week }
}
