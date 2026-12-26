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
  const url = new URL(urls[0])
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

test("прогноз: ошибка ответа — исключение", async () => {
  await assert.rejects(fetchForecast(berlin, undefined, fakeFetch(503, {}).fetch))
  await assert.rejects(fetchForecast(berlin, undefined, fakeFetch(200, {}).fetch))
})

test("поиск города: адрес, разбор, пропуск неполных результатов", async () => {
  const body = { results: [{ name: "Санкт-Петербург", latitude: 59.9, longitude: 30.3, country: "Россия", admin1: "Санкт-Петербург", timezone: "Europe/Moscow" }, { name: "Без координат" }] }
  const { fetch, urls } = fakeFetch(200, body)
  const cities = await searchCities("Санкт-Петербург", undefined, fetch)
  const url = new URL(urls[0])
  assert.equal(url.origin + url.pathname, "https://geocoding-api.open-meteo.com/v1/search")
  assert.equal(url.searchParams.get("name"), "Санкт-Петербург")
  assert.equal(url.searchParams.get("count"), "6")
  assert.equal(url.searchParams.get("language"), "ru")
  assert.equal(url.searchParams.get("format"), "json")
  assert.equal(cities.length, 1)
  assert.equal(cities[0].country, "Россия")
})

test("поиск города: результат без названия пропускается", async () => {
  const body = { results: [{ name: "", latitude: 59.9, longitude: 30.3 }, { latitude: 52.5, longitude: 13.4 }] }
  const { fetch } = fakeFetch(200, body)
  const cities = await searchCities("Берлин", undefined, fetch)
  assert.equal(cities.length, 0)
})

test("поиск города: короче двух символов — без запроса", async () => {
  const { fetch, urls } = fakeFetch(200, { results: [] })
  assert.deepEqual(await searchCities("А", undefined, fetch), [])
  assert.equal(urls.length, 0)
})
