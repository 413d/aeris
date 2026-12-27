import type { HourPoint } from "./types.ts"

export interface CityTime {
  date: string
  hour: number
}

export function cityTime(now: number, utcOffsetSeconds: number, timezone?: string): CityTime {
  if (timezone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date(now))

      let year = ""
      let month = ""
      let day = ""
      let hour = ""
      for (const p of parts) {
        if (p.type === "year") year = p.value
        else if (p.type === "month") month = p.value
        else if (p.type === "day") day = p.value
        else if (p.type === "hour") hour = p.value
      }
      if (year && month && day && hour) {
        return { date: `${year}-${month}-${day}`, hour: Number(hour) }
      }
    } catch {
      // Некорректный IANA-пояс — откат на utcOffsetSeconds
    }
  }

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

function parseHourOfDate(time: string, date: string): number | null {
  const prefix = `${date}T`
  if (!time.startsWith(prefix)) return null
  const hhStr = time.slice(prefix.length, prefix.length + 2)
  if (!/^\d{2}$/.test(hhStr)) return null
  const hh = Number(hhStr)
  return hh >= 0 && hh <= 23 ? hh : null
}

export function selectHoursInWindow(
  hourly: HourPoint[],
  date: string,
  fromHour: number,
  toHour: number,
): HourPoint[] {
  const result: HourPoint[] = []
  for (const h of hourly) {
    const hh = parseHourOfDate(h.time, date)
    if (hh !== null && hh >= fromHour && hh < toHour) {
      result.push(h)
    }
  }
  return result
}

export function hourIndex(hourly: HourPoint[], date: string, hour: number): number {
  const pad = String(hour).padStart(2, "0")
  const target = `${date}T${pad}:00`
  const exact = hourly.findIndex((h) => h.time === target)
  if (exact !== -1) return exact

  for (let i = 0; i < hourly.length; i++) {
    const point = hourly[i]
    if (!point) continue
    const hh = parseHourOfDate(point.time, date)
    if (hh !== null && hh >= hour) {
      return i
    }
  }
  return -1
}
