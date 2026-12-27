import { precipitationSeverity, skyKind, type SkyKind } from "./codes.ts"
import { formatDelta, round } from "./format.ts"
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

type PrecipKind = "drizzle" | "rain" | "snow" | "thunder"

const PHENOMENA: Record<PrecipKind, { will: string; maybe: string }> = {
  thunder: { will: "Будет гроза", maybe: "Возможна гроза" },
  snow: { will: "Будет снег", maybe: "Возможен снег" },
  rain: { will: "Будет дождь", maybe: "Возможен дождь" },
  drizzle: { will: "Будет морось", maybe: "Возможна морось" },
}

function isPrecipKind(kind: SkyKind): kind is PrecipKind {
  return kind in PHENOMENA
}

export function dayVerdict(todayMax: number | null, yesterdayMax: number | null): DayVerdict | null {
  if (todayMax === null || yesterdayMax === null) return null
  const delta = formatDelta(todayMax - yesterdayMax)
  return { kind: delta.kind, degrees: delta.degrees }
}

export function verdictDisplay(verdict: DayVerdict): VerdictDisplay {
  if (verdict.kind === "same") {
    return {
      headline: "ПРИМЕРНО КАК ВЧЕРА.",
      subline: null,
      aria: "Примерно как вчера.",
    }
  }
  const adj = verdict.kind === "warmer" ? "ТЕПЛЕЕ" : "ХОЛОДНЕЕ"
  const adjLower = verdict.kind === "warmer" ? "теплее" : "холоднее"
  return {
    headline: `НА ${verdict.degrees}° ${adj},`,
    subline: "чем вчера.",
    aria: `На ${verdict.degrees}° ${adjLower}, чем вчера.`,
  }
}

export function conditionsSentence(hours: HourPoint[]): string | null {
  if (hours.length === 0) return null

  let strongestPrecip: PrecipKind | null = null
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

  let precipText = "Без осадков"
  if (strongestPrecip !== null) {
    const phrasing = PHENOMENA[strongestPrecip]
    precipText = maxProb >= PRECIP_CERTAIN_MIN ? phrasing.will : phrasing.maybe
  }

  let windText: string | null = null
  if (maxWind !== null) {
    const w = round(maxWind)
    windText = w <= 1 ? "почти без ветра" : `ветер до ${w} м/с`
  }

  return windText !== null ? `${precipText}, ${windText}.` : `${precipText}.`
}
