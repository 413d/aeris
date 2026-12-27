import test from "node:test"
import assert from "node:assert/strict"
import { fetchForecast, searchCities } from "./api.ts"
import type { City } from "./types.ts"

const berlin: City = { name: "Берлин", admin1: "", country: "Германия", latitude: 52.52, longitude: 13.41, timezone: "Europe/Berlin" }

function fakeFetch(status: number, body: unknown): { fetch: typeof fetch; urls: string[] } {
  const urls: string[] = []
  const impl: typeof fetch = async (input) => {
    urls.push(String(input))
    return new Response(JSON.stringify(body), { status })
  }
  return { fetch: impl, urls }
}

const forecastBody = {
  utc_offset_seconds: 3600,
  hourly: { time: ["2026-12-25T00:00"], temperature_2m: [5.1], weather_code: [3], precipitation_probability: [null], wind_speed_10m: [10] },
  daily: { time: ["2026-12-25"], weather_code: [3], temperature_2m_max: [7.2], temperature_2m_min: [1], precipitation_probability_max: [10] },
}

test("прогноз: адрес запроса и разбор ответа", async () => {
  const { fetch, urls } = fakeFetch(200, forecastBody)
  const forecast = await fetchForecast(berlin, undefined, fetch)
  const url = new URL(urls[0]!)
  assert.equal(url.origin + url.pathname, "https://api.open-meteo.com/v1/forecast")
  assert.equal(url.searchParams.get("hourly"), "temperature_2m,weather_code,precipitation_probability,wind_speed_10m")
  assert.equal(url.searchParams.get("daily"), "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max")
  assert.equal(url.searchParams.get("past_days"), "1")
  assert.equal(url.searchParams.get("forecast_days"), "7")
  assert.equal(url.searchParams.get("timezone"), "auto")
  assert.equal(url.searchParams.get("wind_speed_unit"), "ms")
  assert.equal(url.searchParams.get("latitude"), "52.52")
  assert.equal(forecast.utcOffsetSeconds, 3600)
  assert.deepEqual(forecast.hourly[0], { time: "2026-12-25T00:00", temperature: 5.1, weatherCode: 3, precipitationProbability: null, windSpeed: 10 })
  assert.deepEqual(forecast.daily[0], { date: "2026-12-25", weatherCode: 3, tempMax: 7.2, tempMin: 1, precipitationProbabilityMax: 10 })
})

test("прогноз: ошибка ответа и невалидный payload — исключение", async () => {
  await assert.rejects(fetchForecast(berlin, undefined, fakeFetch(503, {}).fetch))
  await assert.rejects(fetchForecast(berlin, undefined, fakeFetch(200, {}).fetch))
  await assert.rejects(
    fetchForecast(
      berlin,
      undefined,
      fakeFetch(200, { utc_offset_seconds: "bad", hourly: { time: [] }, daily: { time: [] } }).fetch,
    ),
  )
})

test("таймаут запроса завершается TimeoutError", async () => {
  const hangingFetch: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true })
    })

  await assert.rejects(
    fetchForecast(berlin, undefined, hangingFetch, 15),
    (err: unknown) => err instanceof Error && err.name === "TimeoutError",
  )
  await assert.rejects(
    searchCities("Берлин", undefined, "en", hangingFetch, 15),
    (err: unknown) => err instanceof Error && err.name === "TimeoutError",
  )
})

test("внешний AbortSignal сохраняет AbortError", async () => {
  const ac = new AbortController()
  const hangingFetch: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true })
    })

  const promise = fetchForecast(berlin, ac.signal, hangingFetch, 5_000)
  ac.abort()
  await assert.rejects(promise, (err: unknown) => err instanceof Error && err.name === "AbortError")
})

test("поиск города: адрес, разбор, сохранение id и пропуск неполных результатов", async () => {
  const body = {
    results: [
      {
        id: 498817,
        name: "Санкт-Петербург",
        latitude: 59.9,
        longitude: 30.3,
        country: "Россия",
        admin1: "Санкт-Петербург",
        timezone: "Europe/Moscow",
      },
      { name: "Без координат" },
    ],
  }
  const { fetch: ruFetch, urls: ruUrls } = fakeFetch(200, body)
  const cities = await searchCities("Санкт-Петербург", undefined, "ru", ruFetch)
  const ruUrl = new URL(ruUrls[0]!)
  assert.equal(ruUrl.origin + ruUrl.pathname, "https://geocoding-api.open-meteo.com/v1/search")
  assert.equal(ruUrl.searchParams.get("name"), "Санкт-Петербург")
  assert.equal(ruUrl.searchParams.get("count"), "6")
  assert.equal(ruUrl.searchParams.get("language"), "ru")
  assert.equal(ruUrl.searchParams.get("format"), "json")
  assert.equal(cities.length, 1)
  assert.equal(cities[0]?.id, 498817)
  assert.equal(cities[0]?.country, "Россия")

  const { fetch: enFetch, urls: enUrls } = fakeFetch(200, { results: [] })
  await searchCities("London", undefined, undefined, enFetch)
  assert.equal(new URL(enUrls[0]!).searchParams.get("language"), "en")
})

test("поиск города: результат без названия пропускается", async () => {
  const body = { results: [{ name: "  ", latitude: 59.9, longitude: 30.3 }, { latitude: 52.5, longitude: 13.4 }] }
  const { fetch } = fakeFetch(200, body)
  const cities = await searchCities("Берлин", undefined, "ru", fetch)
  assert.equal(cities.length, 0)
})

test("поиск города: короче двух символов — без запроса", async () => {
  const { fetch, urls } = fakeFetch(200, { results: [] })
  assert.deepEqual(await searchCities("А", undefined, "en", fetch), [])
  assert.equal(urls.length, 0)
})
