import { skyKind, skyLabel, type SkyKind } from "./codes.ts"
import { formatDateLabel, formatHour, formatProbability, formatTemp } from "./format.ts"
import { conditionsSentence, dayVerdict, type DayVerdict } from "./headline.ts"
import { DEFAULT_LOCALE, type Locale } from "./i18n.ts"
import { buildParts, type PartView } from "./parts.ts"
import { cityTime, hourIndex, shiftDate } from "./time.ts"
import type { Forecast, HourPoint } from "./types.ts"

export interface HourRow {
  id: string
  time: string
  kind: SkyKind
  temp: string | null
  label: string
  precipitation: string | null
  current: boolean
}

export interface DayRow {
  date: string
  dateLabel: string
  kind: SkyKind
  range: string | null
  precipitation: string | null
}

export interface TodayView {
  currentTemp: string | null
  verdict: DayVerdict | null
  conditions: string | null
  parts: PartView[]
  hasParts: boolean
  hours: HourRow[]
  week: DayRow[]
}

export function buildTodayView(
  forecast: Forecast,
  now: number,
  timezone?: string,
  locale: Locale = DEFAULT_LOCALE,
): TodayView {
  const { date: today, hour } = cityTime(now, forecast.utcOffsetSeconds, timezone)

  const startIndex = hourIndex(forecast.hourly, today, hour)
  const remainingHours: HourPoint[] = []
  if (startIndex !== -1) {
    for (let i = startIndex; i < forecast.hourly.length; i++) {
      const point = forecast.hourly[i]
      if (!point || !point.time.startsWith(today)) break
      remainingHours.push(point)
    }
  }

  const hours: HourRow[] = remainingHours.map((point, index) => {
    const kind = skyKind(point.weatherCode)
    return {
      id: point.time,
      time: formatHour(point.time),
      kind,
      temp: point.temperature === null ? null : formatTemp(point.temperature),
      label: skyLabel(kind, locale),
      precipitation: formatProbability(point.precipitationProbability),
      current: index === 0,
    }
  })

  const yesterday = shiftDate(today, -1)
  const todayEntry = forecast.daily.find((d) => d.date === today)
  const yesterdayEntry = forecast.daily.find((d) => d.date === yesterday)
  const verdict = dayVerdict(todayEntry?.tempMax ?? null, yesterdayEntry?.tempMax ?? null)

  const conditions = conditionsSentence(remainingHours, locale)
  const parts = buildParts(forecast, today, locale)
  const hasParts = parts.some((p) => p.temp !== null)

  const week: DayRow[] = forecast.daily
    .filter((d) => d.date >= today)
    .slice(0, 7)
    .map((entry) => ({
      date: entry.date,
      dateLabel: formatDateLabel(entry.date, locale),
      kind: skyKind(entry.weatherCode),
      range:
        entry.tempMin === null || entry.tempMax === null
          ? null
          : `${formatTemp(entry.tempMin)} … ${formatTemp(entry.tempMax)}`,
      precipitation: formatProbability(entry.precipitationProbabilityMax),
    }))

  const currentTemp = hours[0]?.temp ?? null

  return { currentTemp, verdict, conditions, parts, hasParts, hours, week }
}
