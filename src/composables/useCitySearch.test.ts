import test from "node:test"
import assert from "node:assert/strict"
import { ref } from "vue"
import { useCitySearch } from "./useCitySearch.ts"
import type { Locale } from "../weather/i18n.ts"
import type { City } from "../weather/types.ts"

const berlin: City = {
  id: 1,
  name: "Берлин",
  admin1: "Берлин",
  country: "Германия",
  latitude: 52.52,
  longitude: 13.41,
  timezone: "Europe/Berlin",
}

const bern: City = {
  id: 2,
  name: "Берн",
  admin1: "Берн",
  country: "Швейцария",
  latitude: 46.94,
  longitude: 7.44,
  timezone: "Europe/Zurich",
}

const bergen: City = {
  id: 3,
  name: "Берген",
  admin1: "Вестланн",
  country: "Норвегия",
  latitude: 60.39,
  longitude: 5.32,
  timezone: "Europe/Oslo",
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const tick = (ms = 20) => new Promise<void>((resolve) => setTimeout(resolve, ms))

test("короткий запрос и дебаунс", async () => {
  const queries: string[] = []
  const search = useCitySearch({
    debounceMs: 15,
    searchCities: async (q) => {
      queries.push(q)
      return [berlin]
    },
  })

  assert.equal(search.state.value.kind, "idle")

  search.onInput(" Б ")
  await tick(30)
  assert.deepEqual(queries, [])
  assert.equal(search.state.value.kind, "idle")

  // Быстрый повторный ввод сбрасывает предыдущий таймер
  search.onInput("Бе")
  search.onInput("Бер")
  await tick(35)
  assert.deepEqual(queries, ["Бер"])
  assert.equal(search.state.value.kind, "results")
  assert.deepEqual(search.state.value.cities, [berlin])
  assert.equal(search.state.value.activeIndex, -1)

  search.dispose()
})

test("пустой ответ переходит в empty, ошибка — в error, retry защищён длиной >= 2", async () => {
  let fail = true
  let calls = 0
  const search = useCitySearch({
    debounceMs: 5,
    searchCities: async () => {
      calls++
      if (fail) throw new Error("network")
      return []
    },
  })

  // retry при пустом query ничего не делает
  await search.retry()
  assert.equal(calls, 0)

  search.onInput("Берлин")
  await tick(25)
  assert.equal(calls, 1)
  assert.equal(search.state.value.kind, "error")

  fail = false
  await search.retry()
  assert.equal(calls, 2)
  assert.equal(search.state.value.kind, "empty")

  search.dispose()
})

test("гонка abort: устаревший ответ игнорируется и previousCities сохраняются на loading", async () => {
  const d1 = deferred<City[]>()
  const d2 = deferred<City[]>()
  const signals: AbortSignal[] = []
  let idx = 0

  const search = useCitySearch({
    debounceMs: 5,
    searchCities: (_q, signal) => {
      if (signal) signals.push(signal)
      return idx++ === 0 ? d1.promise : d2.promise
    },
  })

  search.onInput("Бер")
  await tick(20)
  assert.equal(search.state.value.kind, "loading")

  // Первый запрос завершается успешно — получаем результаты
  d1.resolve([berlin, bern])
  await d1.promise
  assert.equal(search.state.value.kind, "results")

  // Начинаем второй запрос: во время loading previousCities содержит старые результаты
  search.onInput("Берг")
  await tick(20)
  assert.equal(search.state.value.kind, "loading")
  assert.deepEqual(search.state.value.previousCities, [berlin, bern])

  // Отменяем коротким запросом во время выполнения d2
  search.onInput("Б")
  assert.equal(signals[1]?.aborted, true)
  assert.equal(search.state.value.kind, "idle")

  // Позднее разрешение d2 не должно перезаписать idle
  d2.resolve([bergen])
  await tick(10)
  assert.equal(search.state.value.kind, "idle")

  search.dispose()
})

test("гонка двух in-flight запросов и dispose", async () => {
  const d1 = deferred<City[]>()
  const d2 = deferred<City[]>()
  const signals: AbortSignal[] = []
  let idx = 0

  const search = useCitySearch({
    debounceMs: 5,
    searchCities: (_q, signal) => {
      if (signal) signals.push(signal)
      return idx++ === 0 ? d1.promise : d2.promise
    },
  })

  search.query.value = "Бер"
  const p1 = search.retry()
  search.query.value = "Берг"
  const p2 = search.retry()

  assert.equal(signals[0]?.aborted, true)
  assert.equal(signals[1]?.aborted, false)

  // Старый запрос падает или резолвится позже — игнорируется
  d1.reject(new Error("late failure"))
  await p1
  assert.equal(search.state.value.kind, "loading")

  d2.resolve([bergen])
  await p2
  assert.equal(search.state.value.kind, "results")
  assert.deepEqual(search.state.value.cities, [bergen])

  search.dispose()
})

test("клавиатурная навигация moveActive и selectActive", async () => {
  const search = useCitySearch({
    debounceMs: 5,
    searchCities: async () => [berlin, bern, bergen],
  })

  // В idle навигация ничего не делает
  search.moveActive(1)
  assert.equal(search.selectActive(), null)

  search.onInput("Бер")
  await tick(25)
  assert.equal(search.state.value.kind, "results")
  assert.equal(search.state.value.activeIndex, -1)
  assert.equal(search.selectActive(), null)

  // Вниз с -1 -> 0 -> 1 -> 2 -> оборачивается на 0
  search.moveActive(1)
  assert.equal(search.state.value.activeIndex, 0)
  assert.deepEqual(search.selectActive(), berlin)

  search.moveActive(1)
  assert.equal(search.state.value.activeIndex, 1)
  assert.deepEqual(search.selectActive(), bern)

  search.moveActive(1)
  assert.equal(search.state.value.activeIndex, 2)
  assert.deepEqual(search.selectActive(), bergen)

  search.moveActive(1)
  assert.equal(search.state.value.activeIndex, 0)

  // Вверх с 0 оборачивается на последний (2)
  search.moveActive(-1)
  assert.equal(search.state.value.activeIndex, 2)
  assert.deepEqual(search.selectActive(), bergen)

  // delta === 0 не меняет индекс
  search.moveActive(0)
  assert.equal(search.state.value.activeIndex, 2)

  search.dispose()
})

test("смена locale передаётся в searchCities и перезапрашивает только активные результаты/empty до dispose", async () => {
  const calls: Array<{ q: string; locale: Locale | undefined }> = []
  const locale = ref<Locale>("en")

  const search = useCitySearch({
    locale,
    debounceMs: 5,
    searchCities: async (q, _signal, loc) => {
      calls.push({ q, locale: loc })
      return loc === "ru" ? [{ ...berlin, name: "Берлин" }] : [{ ...berlin, name: "Berlin" }]
    },
  })

  // В idle и при коротком запросе смена языка не делает сетевых вызовов
  locale.value = "ru"
  search.onInput("B")
  locale.value = "en"
  await tick(20)
  assert.deepEqual(calls, [])

  // При показанных результатах смена языка перезапрашивает на новом языке
  search.onInput("Berlin")
  await tick(25)
  assert.deepEqual(calls, [{ q: "Berlin", locale: "en" }])
  assert.equal(search.state.value.kind, "results")
  assert.equal(search.state.value.cities[0]?.name, "Berlin")

  locale.value = "ru"
  await tick(25)
  assert.deepEqual(calls, [
    { q: "Berlin", locale: "en" },
    { q: "Berlin", locale: "ru" },
  ])
  assert.equal(search.state.value.cities[0]?.name, "Берлин")

  // После dispose смена языка больше не вызывает поиск
  search.dispose()
  locale.value = "en"
  await tick(20)
  assert.equal(calls.length, 2)
})

test("смена locale из состояния empty перезапрашивает поиск на новом языке", async () => {
  const calls: Array<{ q: string; locale: Locale | undefined }> = []
  const locale = ref<Locale>("en")

  const search = useCitySearch({
    locale,
    debounceMs: 5,
    searchCities: async (q, _signal, loc) => {
      calls.push({ q, locale: loc })
      return loc === "ru" ? [{ ...berlin, name: "Тверь" }] : []
    },
  })

  search.onInput("Тверь")
  await tick(25)
  assert.equal(search.state.value.kind, "empty")
  assert.deepEqual(calls, [{ q: "Тверь", locale: "en" }])

  locale.value = "ru"
  await tick(25)
  assert.deepEqual(calls, [
    { q: "Тверь", locale: "en" },
    { q: "Тверь", locale: "ru" },
  ])
  assert.equal(search.state.value.kind, "results")
  assert.equal(search.state.value.cities[0]?.name, "Тверь")

  search.dispose()
})

test("смена locale во время загрузки (loading) отменяет устаревший запрос и запрашивает на новом языке", async () => {
  const d1 = deferred<City[]>()
  const d2 = deferred<City[]>()
  const signals: AbortSignal[] = []
  const locales: Array<Locale | undefined> = []
  const locale = ref<Locale>("en")
  let idx = 0

  const search = useCitySearch({
    locale,
    debounceMs: 5,
    searchCities: (_q, signal, loc) => {
      if (signal) signals.push(signal)
      locales.push(loc)
      return idx++ === 0 ? d1.promise : d2.promise
    },
  })

  search.onInput("Berlin")
  await tick(20)
  assert.equal(search.state.value.kind, "loading")
  assert.equal(signals[0]?.aborted, false)

  locale.value = "ru"
  assert.equal(signals[0]?.aborted, true)
  assert.equal(signals[1]?.aborted, false)
  assert.deepEqual(locales, ["en", "ru"])

  d1.resolve([{ ...berlin, name: "Berlin" }])
  await tick(10)
  assert.equal(search.state.value.kind, "loading")

  d2.resolve([{ ...berlin, name: "Берлин" }])
  await d2.promise
  assert.equal(search.state.value.kind, "results")
  assert.equal(search.state.value.cities[0]?.name, "Берлин")

  search.dispose()
})
