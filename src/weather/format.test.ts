import test from "node:test"
import assert from "node:assert/strict"
import { formatDateLabel, formatDelta, formatHour, formatProbability, formatTemp, round } from "./format.ts"

test("округление без минус-нуля", () => {
  assert.equal(round(-0.2), 0)
  assert.ok(!Object.is(round(-0.2), -0))
})

test("температура со знаком", () => {
  assert.equal(formatTemp(3.4), "+3°")
  assert.equal(formatTemp(-1.4), "−1°")
  assert.equal(formatTemp(-0.4), "0°")
  assert.equal(formatTemp(0), "0°")
})

test("разница: порог по округлённому значению", () => {
  assert.deepEqual(formatDelta(1.4), { kind: "same", degrees: 0, text: "0° =", aria: "как вчера" })
  assert.deepEqual(formatDelta(-1.4).kind, "same")
  assert.deepEqual(formatDelta(1.6), { kind: "warmer", degrees: 2, text: "2° ↑", aria: "на 2° теплее, чем вчера" })
  assert.deepEqual(formatDelta(-2.4), { kind: "colder", degrees: 2, text: "2° ↓", aria: "на 2° холоднее, чем вчера" })
  assert.deepEqual(formatDelta(-1.5), { kind: "colder", degrees: 2, text: "2° ↓", aria: "на 2° холоднее, чем вчера" })
})

test("вероятность осадков показывается от 20%", () => {
  assert.equal(formatProbability(null), null)
  assert.equal(formatProbability(10), null)
  assert.equal(formatProbability(20), "20%")
  assert.equal(formatProbability(45.6), "46%")
})

test("дата и время", () => {
  assert.equal(formatDateLabel("2026-12-26"), "сб 26 дек")
  assert.equal(formatDateLabel("2027-01-01"), "пт 1 янв")
  assert.equal(formatDateLabel("2026-05-09"), "сб 9 мая")
  assert.equal(formatDateLabel("not-a-date"), "not-a-date")
  assert.equal(formatHour("2026-12-26T15:00"), "15:00")
})
