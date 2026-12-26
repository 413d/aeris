import test from "node:test"
import assert from "node:assert/strict"
import { buildTodayView } from "./today.ts"
import type { DayPoint, Forecast, HourPoint } from "./types.ts"

const hour = (time: string, temperature: number | null, weatherCode: number, precipitationProbability: number | null): HourPoint =>
  ({ time, temperature, weatherCode, precipitationProbability, windSpeed: 5 })

const day = (date: string, tempMin: number | null, tempMax: number | null, precipitationProbabilityMax: number | null): DayPoint =>
  ({ date, weatherCode: 3, tempMin, tempMax, precipitationProbabilityMax })

const now = Date.UTC(2026, 11, 26, 15, 30) // в городе (сдвиг 0) 15:30

function forecast(hours: HourPoint[], daily: DayPoint[]): Forecast {
  return { utcOffsetSeconds: 0, hourly: hours, daily }
}

const allHours = Array.from({ length: 24 }, (_, i) => hour(`2026-12-26T${String(i).padStart(2, "0")}:00`, i, 3, i % 2 ? null : 10))

test("список часов: с текущего до 23:00, текущий отмечен", () => {
  const view = buildTodayView(forecast(allHours, []), now)
  assert.equal(view.hours.length, 9)
  assert.equal(view.hours[0].time, "15:00")
  assert.equal(view.hours[0].current, true)
  assert.equal(view.hours[1].current, false)
  assert.equal(view.hours.at(-1)?.time, "23:00")
})

test("в 23:30 одна строка", () => {
  const view = buildTodayView(forecast(allHours, []), Date.UTC(2026, 11, 26, 23, 30))
  assert.equal(view.hours.length, 1)
})

test("вероятность null — без процентов, от 20% — с процентами", () => {
  const hours = [hour("2026-12-26T15:00", 1, 3, 10), hour("2026-12-26T16:00", 1, 3, null), hour("2026-12-26T17:00", 1, 61, 20)]
  const view = buildTodayView(forecast(hours, []), now)
  assert.deepEqual(view.hours.map((h) => [h.precipitation, h.label]), [[null, "пасмурно"], [null, "пасмурно"], ["20%", "дождь"]])
})

test("вывод дня берётся из максимумов вчера и сегодня, неделя — дни с сегодня", () => {
  const daily = [day("2026-12-25", 1, 8.6, 10), day("2026-12-26", 1, 10, 40), day("2026-12-27", -3, 2, 70), day("2026-12-28", null, 4, null)]
  const view = buildTodayView(forecast(allHours, daily), now)
  assert.deepEqual(view.verdict, { kind: "same", degrees: 0 })
  assert.equal(view.week.length, 3)
  assert.equal(view.week[0].dateLabel, "сб 26 дек")
  assert.equal(view.week[0].range, "+1° … +10°")
  assert.equal(view.week[0].precipitation, "40%")
  assert.equal(view.week[2].range, null)
})

test("нет текущего часа — не падать", () => {
  const view = buildTodayView(forecast([], []), now)
  assert.deepEqual(view.hours, [])
  assert.equal(view.verdict, null)
  assert.equal(view.conditions, "Без осадков.")
})
