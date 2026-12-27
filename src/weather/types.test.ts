import test from "node:test"
import assert from "node:assert/strict"
import { numOrNull, parseCity, parseForecast } from "./types.ts"

test("numOrNull пропускает только конечные числа", () => {
  assert.equal(numOrNull(0), 0)
  assert.equal(numOrNull(-12.5), -12.5)
  assert.equal(numOrNull(NaN), null)
  assert.equal(numOrNull(Infinity), null)
  assert.equal(numOrNull(-Infinity), null)
  assert.equal(numOrNull("12"), null)
  assert.equal(numOrNull(null), null)
  assert.equal(numOrNull(undefined), null)
})

test("parseCity: валидация имени, координат и сохранение id", () => {
  assert.equal(parseCity(null), null)
  assert.equal(parseCity({ name: "   ", latitude: 50, longitude: 10 }), null)
  assert.equal(parseCity({ name: "A", latitude: 90.1, longitude: 10 }), null)
  assert.equal(parseCity({ name: "A", latitude: -90.1, longitude: 10 }), null)
  assert.equal(parseCity({ name: "A", latitude: 50, longitude: 180.1 }), null)
  assert.equal(parseCity({ name: "A", latitude: 50, longitude: -180.1 }), null)
  assert.equal(parseCity({ name: "A", latitude: NaN, longitude: 10 }), null)

  assert.deepEqual(
    parseCity({ id: 2950159, name: "  Берлин ", latitude: 52.52, longitude: 13.41, country: "Германия" }),
    {
      id: 2950159,
      name: "Берлин",
      admin1: "",
      country: "Германия",
      latitude: 52.52,
      longitude: 13.41,
      timezone: "",
    },
  )

  const boundary = parseCity({ name: "Полюс", latitude: -90, longitude: 180, id: "bad" })
  assert.ok(boundary)
  assert.equal("id" in boundary, false)
})

test("parseForecast: валидация Open-Meteo ответа и санитаризация чисел", () => {
  assert.equal(parseForecast(null), null)
  assert.equal(parseForecast({}), null)
  assert.equal(
    parseForecast({ utc_offset_seconds: NaN, hourly: { time: [] }, daily: { time: [] } }),
    null,
  )
  assert.equal(
    parseForecast({ utc_offset_seconds: 0, hourly: { time: [123] }, daily: { time: [] } }),
    null,
  )
  assert.equal(
    parseForecast({ utc_offset_seconds: 0, hourly: { time: [] }, daily: { time: [null] } }),
    null,
  )

  const parsed = parseForecast({
    utc_offset_seconds: 3600,
    hourly: {
      time: ["2026-12-25T00:00"],
      temperature_2m: [NaN],
      weather_code: ["3"],
      precipitation_probability: [Infinity],
      wind_speed_10m: [4.2],
    },
    daily: {
      time: ["2026-12-25"],
      weather_code: [3],
      temperature_2m_max: ["bad"],
      temperature_2m_min: [-2],
      precipitation_probability_max: [null],
    },
  })

  assert.deepEqual(parsed, {
    utcOffsetSeconds: 3600,
    hourly: [
      {
        time: "2026-12-25T00:00",
        temperature: null,
        weatherCode: null,
        precipitationProbability: null,
        windSpeed: 4.2,
      },
    ],
    daily: [
      {
        date: "2026-12-25",
        weatherCode: 3,
        tempMax: null,
        tempMin: -2,
        precipitationProbabilityMax: null,
      },
    ],
  })
})

test("parseForecast: валидация сохранённого Forecast", () => {
  assert.equal(
    parseForecast({
      utcOffsetSeconds: 0,
      hourly: [{ time: 123 }],
      daily: [],
    }),
    null,
  )

  const cached = parseForecast({
    utcOffsetSeconds: 7200,
    hourly: [{ time: "2026-12-25T00:00", temperature: NaN, weatherCode: 0, precipitationProbability: 10, windSpeed: "x" }],
    daily: [{ date: "2026-12-25", weatherCode: 0, tempMax: 5, tempMin: -1, precipitationProbabilityMax: Infinity }],
  })

  assert.deepEqual(cached, {
    utcOffsetSeconds: 7200,
    hourly: [
      {
        time: "2026-12-25T00:00",
        temperature: null,
        weatherCode: 0,
        precipitationProbability: 10,
        windSpeed: null,
      },
    ],
    daily: [
      {
        date: "2026-12-25",
        weatherCode: 0,
        tempMax: 5,
        tempMin: -1,
        precipitationProbabilityMax: null,
      },
    ],
  })
})
