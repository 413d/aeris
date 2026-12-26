import test from "node:test"
import assert from "node:assert/strict"
import { conditionsSentence, dayVerdict } from "./headline.ts"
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

test("дождь: «будет» от 60%, иначе «возможен»", () => {
  assert.equal(conditionsSentence([hour(61, 40, 9.4), hour(61, 70, 4)]), "Будет дождь, ветер до 9 м/с.")
  assert.equal(conditionsSentence([hour(61, 30, 4), hour(61, 50, 4)]), "Возможен дождь, ветер до 4 м/с.")
})

test("берётся самое сильное явление и его вероятность", () => {
  assert.equal(conditionsSentence([hour(95, 50, 4), hour(61, 90, 4)]), "Возможна гроза, ветер до 4 м/с.")
  assert.equal(conditionsSentence([hour(71, 100, 0.6)]), "Будет снег, почти без ветра.")
})

test("без осадков и без данных о ветре", () => {
  assert.equal(conditionsSentence([hour(3, 0, 12.4)]), "Без осадков, ветер до 12 м/с.")
  assert.equal(conditionsSentence([hour(61, null, null)]), "Возможен дождь.")
  assert.equal(conditionsSentence([]), "Без осадков.")
})
