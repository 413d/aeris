import test from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_LOCALE, MESSAGES, normalizeLocale, resolveLocale } from "./i18n.ts"

test("DEFAULT_LOCALE — английский", () => {
  assert.equal(DEFAULT_LOCALE, "en")
})

test("normalizeLocale распознаёт en/ru с регионом и отбрасывает неподдерживаемые значения", () => {
  assert.equal(normalizeLocale("en"), "en")
  assert.equal(normalizeLocale("EN-US"), "en")
  assert.equal(normalizeLocale("ru"), "ru")
  assert.equal(normalizeLocale("RU_ru"), "ru")
  assert.equal(normalizeLocale("fr"), null)
  assert.equal(normalizeLocale("run"), null)
  assert.equal(normalizeLocale(""), null)
  assert.equal(normalizeLocale(123), null)
  assert.equal(normalizeLocale(null), null)
})

test("resolveLocale учитывает приоритет: saved -> primary browser language -> fallback en", () => {
  assert.equal(resolveLocale("ru", ["en-US"], "en-US"), "ru")
  assert.equal(resolveLocale("en", ["ru-RU"], "ru-RU"), "en")
  // Повреждённый или неподдерживаемый saved откатывается на язык браузера
  assert.equal(resolveLocale("fr", ["ru-RU", "en-US"], "en"), "ru")
  assert.equal(resolveLocale(null, ["ru-BY"], "en"), "ru")
  assert.equal(resolveLocale(null, undefined, "RU_ru"), "ru")
  // Вторичный русский в списке браузера не включает русский, если основной — английский
  assert.equal(resolveLocale(null, ["en-US", "ru-RU"], "ru-RU"), "en")
  // Пустые/отсутствующие данные браузера дают fallback en
  assert.equal(resolveLocale(null, [], ""), "en")
  assert.equal(resolveLocale(undefined, undefined, undefined), "en")
})

test("MESSAGES содержит полные словари для en и ru", () => {
  assert.deepEqual(Object.keys(MESSAGES).sort(), ["en", "ru"])
  assert.equal(MESSAGES.en.parts.day, "day")
  assert.equal(MESSAGES.ru.parts.day, "день")
  assert.equal(MESSAGES.en.verdict.sameHeadline, "ABOUT THE SAME AS YESTERDAY.")
  assert.equal(MESSAGES.ru.verdict.sameHeadline, "ПРИМЕРНО КАК ВЧЕРА.")
})
