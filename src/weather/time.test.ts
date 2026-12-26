import test from "node:test"
import assert from "node:assert/strict"
import { cityTime, hourIndex, shiftDate } from "./time.ts"
import type { HourPoint } from "./types.ts"

const hour = (time: string): HourPoint => ({ time, temperature: null, weatherCode: null, precipitationProbability: null, windSpeed: null })

test("сегодня и час считаются в поясе города, а не UTC", () => {
  const now = Date.UTC(2026, 11, 25, 22, 30)
  assert.deepEqual(cityTime(now, 3 * 3600), { date: "2026-12-26", hour: 1 })
  assert.deepEqual(cityTime(now, -5 * 3600), { date: "2026-12-25", hour: 17 })
})

test("сдвиг даты через границы месяца и года", () => {
  assert.equal(shiftDate("2026-12-26", 1), "2026-12-27")
  assert.equal(shiftDate("2027-01-01", -1), "2026-12-31")
  assert.equal(shiftDate("2026-03-01", -1), "2026-02-28")
})

test("индекс часа в массиве, или −1", () => {
  const hourly = [hour("2026-12-26T14:00"), hour("2026-12-26T15:00")]
  assert.equal(hourIndex(hourly, "2026-12-26", 15), 1)
  assert.equal(hourIndex(hourly, "2026-12-26", 3), -1)
})
