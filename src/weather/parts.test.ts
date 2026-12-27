import test from "node:test"
import assert from "node:assert/strict"
import { buildParts } from "./parts.ts"
import type { Forecast, HourPoint } from "./types.ts"

const hour = (time: string, temperature: number | null, weatherCode: number | null): HourPoint =>
  ({ time, temperature, weatherCode, precipitationProbability: null, windSpeed: null })

function forecast(hours: HourPoint[]): Forecast {
  return { utcOffsetSeconds: 0, hourly: hours, daily: [] }
}

function hoursOf(date: string, from: number, temperature: number | null, weatherCode = 3): HourPoint[] {
  return Array.from({ length: 6 }, (_, i) => hour(`${date}T${String(from + i).padStart(2, "0")}:00`, temperature, weatherCode))
}

test("утро сегодня против утра вчера (по умолчанию en, а также ru)", () => {
  const parts = buildParts(forecast([...hoursOf("2026-12-25", 6, -1), ...hoursOf("2026-12-26", 6, 1)]), "2026-12-26")
  assert.equal(parts[0]?.key, "morning")
  assert.equal(parts[0]?.name, "morning")
  assert.equal(parts[0]?.temp, "+1°")
  assert.deepEqual(parts[0]?.delta?.kind, "warmer")
  assert.equal(parts[0]?.delta?.text, "2° ↑")

  const ruParts = buildParts(forecast([...hoursOf("2026-12-25", 6, -1), ...hoursOf("2026-12-26", 6, 1)]), "2026-12-26", "ru")
  assert.equal(ruParts[0]?.key, "morning")
  assert.equal(ruParts[0]?.name, "утро")
})

test("ночь — предстоящая против прошедшей", () => {
  const parts = buildParts(forecast([...hoursOf("2026-12-26", 0, 0), ...hoursOf("2026-12-27", 0, -3)]), "2026-12-26")
  assert.equal(parts[3]?.key, "night")
  assert.equal(parts[3]?.name, "night")
  assert.equal(parts[3]?.temp, "−3°")
  assert.equal(parts[3]?.delta?.text, "3° ↓")

  const ruParts = buildParts(forecast([...hoursOf("2026-12-26", 0, 0), ...hoursOf("2026-12-27", 0, -3)]), "2026-12-26", "ru")
  assert.equal(ruParts[3]?.key, "night")
  assert.equal(ruParts[3]?.name, "ночь")
})

test("иконка: сильнейшее явление, иначе самый частый вид", () => {
  const codes = [3, 3, 3, 61, 3, 3]
  const day = hoursOf("2026-12-26", 12, 1).map((h, i) => ({ ...h, weatherCode: codes[i] ?? null }))
  assert.equal(buildParts(forecast(day), "2026-12-26")[1]?.kind, "rain")
  const evening = [0, 0, 2, 0, 2, 0]
  const ev = hoursOf("2026-12-26", 18, 1).map((h, i) => ({ ...h, weatherCode: evening[i] ?? null }))
  assert.equal(buildParts(forecast(ev), "2026-12-26")[2]?.kind, "clear")
})

test("нет данных, null в температуре или null во всех кодах погоды", () => {
  const empty = buildParts(forecast([]), "2026-12-26")
  assert.deepEqual(
    empty.map((p) => [p.temp, p.kind, p.delta]),
    [
      [null, null, null],
      [null, null, null],
      [null, null, null],
      [null, null, null],
    ],
  )

  const withNull = buildParts(
    forecast([...hoursOf("2026-12-25", 6, 0), hour("2026-12-26T06:00", null, 3), hour("2026-12-26T07:00", 4, 3)]),
    "2026-12-26",
  )
  assert.equal(withNull[0]?.temp, "+4°")
  assert.equal(withNull[0]?.kind, "overcast")

  const noCodes = buildParts(forecast([hour("2026-12-26T08:00", 2, null)]), "2026-12-26")
  assert.equal(noCodes[0]?.temp, "+2°")
  assert.equal(noCodes[0]?.kind, null)
})
