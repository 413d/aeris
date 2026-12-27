import test from "node:test"
import assert from "node:assert/strict"
import { cityTime, hourIndex, selectHoursInWindow, shiftDate } from "./time.ts"
import type { HourPoint } from "./types.ts"

const hour = (time: string): HourPoint => ({
  time,
  temperature: null,
  weatherCode: null,
  precipitationProbability: null,
  windSpeed: null,
})

test("сегодня и час считаются в поясе города, а не UTC", () => {
  const now = Date.UTC(2026, 11, 25, 22, 30)
  assert.deepEqual(cityTime(now, 3 * 3600), { date: "2026-12-26", hour: 1 })
  assert.deepEqual(cityTime(now, -5 * 3600), { date: "2026-12-25", hour: 17 })
})

test("cityTime учитывает DST по IANA timezone и откатывается при некорректной зоне", () => {
  // Переход на летнее время в Europe/Berlin: 2026-03-29 01:00 UTC -> 03:00 CEST (UTC+2)
  const beforeDst = Date.UTC(2026, 2, 29, 0, 30)
  const afterDst = Date.UTC(2026, 2, 29, 1, 30)
  // Даже со старым utcOffsetSeconds=3600, timezone даёт правильный час
  assert.deepEqual(cityTime(beforeDst, 3600, "Europe/Berlin"), { date: "2026-03-29", hour: 1 })
  assert.deepEqual(cityTime(afterDst, 3600, "Europe/Berlin"), { date: "2026-03-29", hour: 3 })

  // Полночь 23:00 UTC 28 марта в Берлине уже 2026-03-29 00:00 (h23 -> 0, не 24)
  const midnight = Date.UTC(2026, 2, 28, 23, 0)
  assert.deepEqual(cityTime(midnight, 3600, "Europe/Berlin"), { date: "2026-03-29", hour: 0 })

  // Невалидная timezone откатывается на utcOffsetSeconds
  assert.deepEqual(cityTime(afterDst, 3600, "Invalid/Zone"), { date: "2026-03-29", hour: 2 })
})

test("сдвиг даты через границы месяца и года", () => {
  assert.equal(shiftDate("2026-12-26", 1), "2026-12-27")
  assert.equal(shiftDate("2027-01-01", -1), "2026-12-31")
  assert.equal(shiftDate("2026-03-01", -1), "2026-02-28")
})

test("selectHoursInWindow выбирает часы [fromHour, toHour) за дату", () => {
  const hourly = [
    hour("2026-12-26T05:00"),
    hour("2026-12-26T06:00"),
    hour("2026-12-26T11:00"),
    hour("2026-12-26T12:00"),
    hour("2026-12-26T"),
  ]
  assert.deepEqual(
    selectHoursInWindow(hourly, "2026-12-26", 6, 12).map((h) => h.time),
    ["2026-12-26T06:00", "2026-12-26T11:00"],
  )
})

test("hourIndex: точное совпадение, fallback на первый >= target, или −1", () => {
  const hourly = [hour("2026-12-26T14:00"), hour("2026-12-26T16:00")]
  assert.equal(hourIndex(hourly, "2026-12-26", 16), 1)
  assert.equal(hourIndex(hourly, "2026-12-26", 15), 1)
  assert.equal(hourIndex(hourly, "2026-12-26", 3), 0)
  assert.equal(hourIndex(hourly, "2026-12-26", 17), -1)
  assert.equal(hourIndex(hourly, "2026-12-27", 3), -1)
})
