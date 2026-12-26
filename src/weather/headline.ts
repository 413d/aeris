import { precipitationSeverity, skyKind, type SkyKind } from "./codes.ts"
import { formatDelta, round } from "./format.ts"
import type { HourPoint } from "./types.ts"

export interface DayVerdict {
  kind: "warmer" | "colder" | "same"
  degrees: number
}

const PHENOMENA: Record<string, { will: string; maybe: string }> = {
  thunder: { will: "Будет гроза", maybe: "Возможна гроза" },
  snow: { will: "Будет снег", maybe: "Возможен снег" },
  rain: { will: "Будет дождь", maybe: "Возможен дождь" },
  drizzle: { will: "Будет морось", maybe: "Возможна морось" },
}

export function dayVerdict(todayMax: number | null, yesterdayMax: number | null): DayVerdict | null {
  if (todayMax === null || yesterdayMax === null) return null
  const delta = formatDelta(todayMax - yesterdayMax)
  return { kind: delta.kind, degrees: delta.degrees }
}

export function conditionsSentence(hours: HourPoint[]): string {
  let maxSeverity = 0
  let strongestKind: SkyKind | null = null

  for (const h of hours) {
    const kind = skyKind(h.weatherCode)
    const sev = precipitationSeverity(kind)
    if (sev > maxSeverity) {
      maxSeverity = sev
      strongestKind = kind
    }
  }

  let precipText = "Без осадков"
  if (strongestKind && maxSeverity > 0) {
    let maxProb = 0
    for (const h of hours) {
      if (skyKind(h.weatherCode) === strongestKind && h.precipitationProbability !== null) {
        if (h.precipitationProbability > maxProb) {
          maxProb = h.precipitationProbability
        }
      }
    }
    const phrasing = PHENOMENA[strongestKind]
    precipText = maxProb >= 60 ? phrasing.will : phrasing.maybe
  }

  let maxWind: number | null = null
  for (const h of hours) {
    if (h.windSpeed !== null && (maxWind === null || h.windSpeed > maxWind)) {
      maxWind = h.windSpeed
    }
  }

  let windText: string | null = null
  if (maxWind !== null) {
    const w = round(maxWind)
    windText = w <= 1 ? "почти без ветра" : `ветер до ${w} м/с`
  }

  if (windText !== null) {
    return `${precipText}, ${windText}.`
  }
  return `${precipText}.`
}
