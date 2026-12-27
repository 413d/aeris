import test from "node:test"
import assert from "node:assert/strict"
import { buildTodayView } from "./today.ts"
import type { DayPoint, Forecast, HourPoint } from "./types.ts"

const hour = (
  time: string,
  temperature: number | null,
  weatherCode: number,
  precipitationProbability: number | null,
): HourPoint => ({ time, temperature, weatherCode, precipitationProbability, windSpeed: 5 })

const day = (
  date: string,
  tempMin: number | null,
  tempMax: number | null,
  precipitationProbabilityMax: number | null,
): DayPoint => ({ date, weatherCode: 3, tempMin, tempMax, precipitationProbabilityMax })

const now = Date.UTC(2026, 11, 26, 15, 30) // в городе (сдвиг 0) 15:30

function forecast(hours: HourPoint[], daily: DayPoint[], utcOffsetSeconds = 0): Forecast {
  return { utcOffsetSeconds, hourly: hours, daily }
}

const allHours = Array.from({ length: 24 }, (_, i) =>
  hour(`2026-12-26T${String(i).padStart(2, "0")}:00`, i, 3, i % 2 ? null : 10),
)

test("список часов: с текущего до 23:00, текущий отмечен, id и date сохранены", () => {
  const view = buildTodayView(forecast(allHours, [day("2026-12-26", 1, 10, 40)]), now)
  assert.equal(view.currentTemp, "+15°")
  assert.equal(view.hours.length, 9)
  assert.equal(view.hours[0]?.id, "2026-12-26T15:00")
  assert.equal(view.hours[0]?.time, "15:00")
  assert.equal(view.hours[0]?.current, true)
  assert.equal(view.hours[1]?.current, false)
  assert.equal(view.hours.at(-1)?.time, "23:00")
  assert.equal(view.hasParts, true)
  assert.equal(view.week[0]?.date, "2026-12-26")
})

test("в 23:30 одна строка", () => {
  const view = buildTodayView(forecast(allHours, []), Date.UTC(2026, 11, 26, 23, 30))
  assert.equal(view.hours.length, 1)
})

test("отсутствующий точный час откатывается к первому >= target часа за сегодня", () => {
  const dstHours = [
    hour("2026-03-29T01:00", 5, 3, 0),
    hour("2026-03-29T03:00", 6, 3, 0),
    hour("2026-03-29T04:00", 7, 3, 0),
  ]
  const view = buildTodayView(forecast(dstHours, [], 3600), Date.UTC(2026, 2, 29, 1, 30), "Europe/Berlin")
  assert.deepEqual(
    view.hours.map((h) => h.time),
    ["03:00", "04:00"],
  )

  // Если целевого часа 02:00 нет (например DST сдвиг), берётся 03:00
  const fallbackView = buildTodayView(forecast(dstHours, [], 7200), Date.UTC(2026, 2, 29, 0, 15))
  assert.deepEqual(
    fallbackView.hours.map((h) => h.time),
    ["03:00", "04:00"],
  )
})

test("вероятность null — без процентов, от 20% — с процентами", () => {
  const hours = [
    hour("2026-12-26T15:00", 1, 3, 10),
    hour("2026-12-26T16:00", 1, 3, null),
    hour("2026-12-26T17:00", 1, 61, 20),
  ]
  const view = buildTodayView(forecast(hours, []), now)
  assert.deepEqual(
    view.hours.map((h) => [h.precipitation, h.label]),
    [
      [null, "overcast"],
      [null, "overcast"],
      ["20%", "rain"],
    ],
  )
  const ruView = buildTodayView(forecast(hours, []), now, undefined, "ru")
  assert.deepEqual(
    ruView.hours.map((h) => [h.precipitation, h.label]),
    [
      [null, "пасмурно"],
      [null, "пасмурно"],
      ["20%", "дождь"],
    ],
  )
})

test("вывод дня берётся из максимумов вчера и сегодня, неделя — дни с сегодня", () => {
  const daily = [
    day("2026-12-25", 1, 8.6, 10),
    day("2026-12-26", 1, 10, 40),
    day("2026-12-27", -3, 2, 70),
    day("2026-12-28", null, 4, null),
  ]
  const view = buildTodayView(forecast(allHours, daily), now)
  assert.deepEqual(view.verdict, { kind: "same", degrees: 0 })
  assert.equal(view.week.length, 3)
  assert.equal(view.week[0]?.date, "2026-12-26")
  assert.equal(view.week[0]?.dateLabel, "Sat 26 Dec")
  assert.equal(view.week[0]?.range, "+1° … +10°")
  assert.equal(view.week[0]?.precipitation, "40%")
  assert.equal(view.week[2]?.range, null)

  const ruView = buildTodayView(forecast(allHours, daily), now, undefined, "ru")
  assert.equal(ruView.week[0]?.dateLabel, "сб 26 дек")
})

test("нет данных — не падать, currentTemp/conditions null и hasParts false", () => {
  const view = buildTodayView(forecast([], []), now)
  assert.equal(view.currentTemp, null)
  assert.deepEqual(view.hours, [])
  assert.equal(view.verdict, null)
  assert.equal(view.conditions, null)
  assert.equal(view.hasParts, false)
})
