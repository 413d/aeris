import test from "node:test"
import assert from "node:assert/strict"
import { conditionsSentence, dayVerdict, verdictDisplay } from "./headline.ts"
import type { HourPoint } from "./types.ts"

const hour = (weatherCode: number, precipitationProbability: number | null, windSpeed: number | null): HourPoint =>
  ({ time: "2026-12-26T15:00", temperature: 1, weatherCode, precipitationProbability, windSpeed })

test("вывод дня: порог по округлённой разнице", () => {
  assert.deepEqual(dayVerdict(10, 8.6), { kind: "same", degrees: 0 })
  assert.deepEqual(dayVerdict(3.4, 1.9), { kind: "warmer", degrees: 2 })
  assert.deepEqual(dayVerdict(5, 8), { kind: "colder", degrees: 3 })
  assert.deepEqual(dayVerdict(8.5, 10), { kind: "colder", degrees: 2 })
})

test("вывода нет, если не хватает данных", () => {
  assert.equal(dayVerdict(null, 5), null)
  assert.equal(dayVerdict(5, null), null)
})

test("verdictDisplay возвращает готовые строки (по умолчанию en, а также ru)", () => {
  assert.equal(verdictDisplay({ kind: "same", degrees: 0 }), "About the same as yesterday")
  assert.equal(verdictDisplay({ kind: "warmer", degrees: 4 }), "4° warmer than yesterday")
  assert.equal(verdictDisplay({ kind: "colder", degrees: 3 }), "3° colder than yesterday")

  assert.equal(verdictDisplay({ kind: "same", degrees: 0 }, "ru"), "Примерно как вчера")
  assert.equal(verdictDisplay({ kind: "warmer", degrees: 4 }, "ru"), "На 4° теплее, чем вчера")
  assert.equal(verdictDisplay({ kind: "colder", degrees: 3 }, "ru"), "На 3° холоднее, чем вчера")
})

test("дождь: «будет» / expected от 60%, иначе «возможен» / Possible", () => {
  assert.equal(conditionsSentence([hour(61, 40, 9.4), hour(61, 70, 4)]), "Rain expected, wind up to 9\u00a0m/s.")
  assert.equal(conditionsSentence([hour(61, 30, 4), hour(61, 50, 4)]), "Possible rain, wind up to 4\u00a0m/s.")
  assert.equal(conditionsSentence([hour(61, 40, 9.4), hour(61, 70, 4)], "ru"), "Будет дождь, ветер до 9\u00a0м/с.")
  assert.equal(conditionsSentence([hour(61, 30, 4), hour(61, 50, 4)], "ru"), "Возможен дождь, ветер до 4\u00a0м/с.")
})

test("берётся самое сильное явление и его вероятность", () => {
  assert.equal(conditionsSentence([hour(95, 50, 4), hour(61, 90, 4)]), "Possible thunderstorm, wind up to 4\u00a0m/s.")
  assert.equal(conditionsSentence([hour(71, 100, 0.6)]), "Snow expected, almost no wind.")
  assert.equal(conditionsSentence([hour(95, 50, 4), hour(61, 90, 4)], "ru"), "Возможна гроза, ветер до 4\u00a0м/с.")
  assert.equal(conditionsSentence([hour(71, 100, 0.6)], "ru"), "Будет снег, почти без ветра.")
})

test("без осадков, без данных о ветре и пустой массив часов", () => {
  assert.equal(conditionsSentence([hour(3, 0, 12.4)]), "No precipitation, wind up to 12\u00a0m/s.")
  assert.equal(conditionsSentence([hour(61, null, null)]), "Possible rain.")
  assert.equal(conditionsSentence([hour(3, 0, 12.4)], "ru"), "Без осадков, ветер до 12\u00a0м/с.")
  assert.equal(conditionsSentence([hour(61, null, null)], "ru"), "Возможен дождь.")
  assert.equal(conditionsSentence([]), null)
})
