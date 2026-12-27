import { precipitationSeverity, skyKind, type SkyKind } from "./codes.ts"
import { formatDelta, round } from "./format.ts"
import { DEFAULT_LOCALE, MESSAGES, type Locale, type PrecipPhenomenon } from "./i18n.ts"
import type { HourPoint } from "./types.ts"

export const PRECIP_CERTAIN_MIN = 60

export interface DayVerdict {
  kind: "warmer" | "colder" | "same"
  degrees: number
}

export interface VerdictDisplay {
  headline: string
  subline: string | null
  aria: string
}

function isPrecipKind(kind: SkyKind): kind is PrecipPhenomenon {
  return kind === "drizzle" || kind === "rain" || kind === "snow" || kind === "thunder"
}

export function dayVerdict(todayMax: number | null, yesterdayMax: number | null): DayVerdict | null {
  if (todayMax === null || yesterdayMax === null) return null
  const delta = formatDelta(todayMax - yesterdayMax)
  return { kind: delta.kind, degrees: delta.degrees }
}

export function verdictDisplay(verdict: DayVerdict, locale: Locale = DEFAULT_LOCALE): VerdictDisplay {
  const t = MESSAGES[locale].verdict
  if (verdict.kind === "same") {
    return {
      headline: t.sameHeadline,
      subline: null,
      aria: t.sameAria,
    }
  }
  if (verdict.kind === "warmer") {
    return {
      headline: t.warmerHeadline(verdict.degrees),
      subline: t.subline,
      aria: t.warmerAria(verdict.degrees),
    }
  }
  return {
    headline: t.colderHeadline(verdict.degrees),
    subline: t.subline,
    aria: t.colderAria(verdict.degrees),
  }
}

export function conditionsSentence(hours: HourPoint[], locale: Locale = DEFAULT_LOCALE): string | null {
  if (hours.length === 0) return null

  const t = MESSAGES[locale].conditions
  let strongestPrecip: PrecipPhenomenon | null = null
  let strongestSeverity = 0
  let maxProb = 0
  let maxWind: number | null = null

  for (const h of hours) {
    const kind = skyKind(h.weatherCode)
    if (isPrecipKind(kind)) {
      const sev = precipitationSeverity(kind)
      const prob = h.precipitationProbability ?? 0
      if (sev > strongestSeverity) {
        strongestSeverity = sev
        strongestPrecip = kind
        maxProb = prob
      } else if (kind === strongestPrecip && prob > maxProb) {
        maxProb = prob
      }
    }

    if (h.windSpeed !== null && (maxWind === null || h.windSpeed > maxWind)) {
      maxWind = h.windSpeed
    }
  }

  let precipText = t.noPrecipitation
  if (strongestPrecip !== null) {
    const phrasing = t.phenomena[strongestPrecip]
    precipText = maxProb >= PRECIP_CERTAIN_MIN ? phrasing.will : phrasing.maybe
  }

  let windText: string | null = null
  if (maxWind !== null) {
    const w = round(maxWind)
    windText = w <= 1 ? t.almostNoWind : t.windUpTo(w)
  }

  return windText !== null ? `${precipText}, ${windText}.` : `${precipText}.`
}
