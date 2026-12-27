import test from "node:test"
import assert from "node:assert/strict"
import { useLocale } from "./useLocale.ts"
import type { Locale } from "../weather/i18n.ts"

test("useLocale: сохранённая локаль перебивает язык браузера и синхронизирует html lang", () => {
  const langs: Locale[] = []
  const ctrl = useLocale({
    loadLocale: () => "en",
    getNavigatorLanguages: () => ["ru-RU"],
    getNavigatorLanguage: () => "ru-RU",
    setDocumentLang: (l) => void langs.push(l),
  })

  assert.equal(ctrl.locale.value, "en")
  assert.deepEqual(langs, ["en"])
})

test("useLocale: без сохранённой локали определяет русский по основному языку браузера и иначе падает в en", () => {
  const ru = useLocale({
    loadLocale: () => null,
    getNavigatorLanguages: () => ["ru-RU", "en-US"],
    setDocumentLang: () => {},
  })
  assert.equal(ru.locale.value, "ru")

  const enPrimary = useLocale({
    loadLocale: () => null,
    getNavigatorLanguages: () => ["en-US", "ru-RU"],
    getNavigatorLanguage: () => "ru-RU",
    setDocumentLang: () => {},
  })
  assert.equal(enPrimary.locale.value, "en")

  const empty = useLocale({
    loadLocale: () => null,
    getNavigatorLanguages: () => [],
    getNavigatorLanguage: () => "",
    setDocumentLang: () => {},
  })
  assert.equal(empty.locale.value, "en")
})

test("useLocale: setLocale обновляет реактивное состояние, html lang и сохраняет, а при ошибке storage остаётся в памяти", () => {
  const saved: Locale[] = []
  const langs: Locale[] = []
  let allowSave = true

  const ctrl = useLocale({
    loadLocale: () => null,
    getNavigatorLanguages: () => ["en-US"],
    saveLocale: (l) => {
      saved.push(l)
      return allowSave
    },
    setDocumentLang: (l) => void langs.push(l),
  })

  assert.equal(ctrl.locale.value, "en")
  assert.equal(ctrl.setLocale("ru"), true)
  assert.equal(ctrl.locale.value, "ru")
  assert.deepEqual(saved, ["ru"])
  assert.deepEqual(langs, ["en", "ru"])

  allowSave = false
  assert.equal(ctrl.setLocale("en"), false)
  assert.equal(ctrl.locale.value, "en")
  assert.deepEqual(langs, ["en", "ru", "en"])
})
