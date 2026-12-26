export interface Delta {
  kind: "colder" | "warmer" | "same"
  degrees: number
  text: string
  aria: string
}

const DAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"]
const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"]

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

export function formatDelta(delta: number): Delta {
  const d = round(delta)
  if (Math.abs(d) <= 1) {
    return { kind: "same", degrees: 0, text: "0° =", aria: "как вчера" }
  }
  const degrees = Math.abs(d)
  if (d > 0) {
    return { kind: "warmer", degrees, text: `${degrees}° ↑`, aria: `на ${degrees}° теплее, чем вчера` }
  }
  return { kind: "colder", degrees, text: `${degrees}° ↓`, aria: `на ${degrees}° холоднее, чем вчера` }
}

export function formatProbability(p: number | null): string | null {
  if (p === null) return null
  const r = round(p)
  if (r < 20) return null
  return `${r}%`
}

export function formatDateLabel(date: string): string {
  const d = new Date(date + "T00:00:00Z")
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

export function formatHour(time: string): string {
  const t = time.includes("T") ? time.split("T")[1] : time
  return t.slice(0, 5)
}
