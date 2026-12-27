import { DEFAULT_LOCALE, MESSAGES, type Locale } from "./i18n.ts"

export const SAME_DELTA_MAX = 1
export const PRECIP_MIN_SHOW = 20

export interface Delta {
  kind: "colder" | "warmer" | "same"
  degrees: number
  text: string
  aria: string
}

export function round(n: number): number {
  const r = Math.sign(n) * Math.round(Math.abs(n))
  return r === 0 ? 0 : r
}

export function formatTemp(n: number): string {
  const r = round(n)
  if (r > 0) return `+${r}°`
  if (r < 0) return `−${Math.abs(r)}°`
  return "0°"
}

export function formatDelta(delta: number, locale: Locale = DEFAULT_LOCALE): Delta {
  const t = MESSAGES[locale].delta
  const d = round(delta)
  if (Math.abs(d) <= SAME_DELTA_MAX) {
    return { kind: "same", degrees: 0, text: "0° =", aria: t.sameAria }
  }
  const degrees = Math.abs(d)
  if (d > 0) {
    return { kind: "warmer", degrees, text: `${degrees}° ↑`, aria: t.warmerAria(degrees) }
  }
  return { kind: "colder", degrees, text: `${degrees}° ↓`, aria: t.colderAria(degrees) }
}

export function formatProbability(p: number | null): string | null {
  if (p === null) return null
  const r = round(p)
  if (r < PRECIP_MIN_SHOW) return null
  return `${r}%`
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>()

function dateFormatter(timeLocale: string): Intl.DateTimeFormat {
  let formatter = dateFormatters.get(timeLocale)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(timeLocale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    })
    dateFormatters.set(timeLocale, formatter)
  }
  return formatter
}

export function formatDateLabel(date: string, locale: Locale = DEFAULT_LOCALE): string {
  const d = new Date(date + "T00:00:00Z")
  if (Number.isNaN(d.getTime())) return date
  const parts = dateFormatter(MESSAGES[locale].ui.timeLocale).formatToParts(d)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ""
  const weekday = part("weekday")
  const day = part("day")
  const month = part("month").replace(/\.$/, "")
  if (!weekday || !day || !month) return date
  return `${weekday} ${day} ${month}`
}

export function formatHour(time: string): string {
  const idx = time.indexOf("T")
  const t = idx !== -1 ? time.slice(idx + 1) : time
  return t.slice(0, 5)
}
