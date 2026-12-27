import test from "node:test"
import assert from "node:assert/strict"
import { dominantKind, precipitationSeverity, skyKind, skyLabel, type SkyKind } from "./codes.ts"

test("код погоды → вид неба", () => {
  assert.equal(skyKind(0), "clear")
  assert.equal(skyKind(1), "partly")
  assert.equal(skyKind(2), "cloudy")
  assert.equal(skyKind(3), "overcast")
  assert.equal(skyKind(45), "fog")
  assert.equal(skyKind(51), "drizzle")
  assert.equal(skyKind(82), "rain")
  assert.equal(skyKind(86), "snow")
  assert.equal(skyKind(99), "thunder")
  assert.equal(skyKind(null), "overcast")
  assert.equal(skyKind(123), "overcast")
})

test("вид неба → слово (по умолчанию en, а также ru)", () => {
  const kinds: SkyKind[] = ["clear", "partly", "cloudy", "overcast", "fog", "drizzle", "rain", "snow", "thunder"]
  assert.deepEqual(
    kinds.map((k) => skyLabel(k)),
    ["clear", "partly cloudy", "cloudy", "overcast", "fog", "drizzle", "rain", "snow", "thunderstorm"],
  )
  assert.deepEqual(
    kinds.map((k) => skyLabel(k, "ru")),
    ["ясно", "малооблачно", "облачно", "пасмурно", "туман", "морось", "дождь", "снег", "гроза"],
  )
})

test("сила явления растёт: морось, дождь, снег, гроза", () => {
  assert.ok(precipitationSeverity("thunder") > precipitationSeverity("snow"))
  assert.ok(precipitationSeverity("snow") > precipitationSeverity("rain"))
  assert.ok(precipitationSeverity("rain") > precipitationSeverity("drizzle"))
  assert.equal(precipitationSeverity("cloudy"), 0)
})

test("главный вид: сильнейшее явление, иначе самый частый", () => {
  assert.equal(dominantKind(["cloudy", "rain", "cloudy"]), "rain")
  assert.equal(dominantKind(["clear", "cloudy", "clear"]), "clear")
  assert.equal(dominantKind(["partly", "cloudy"]), "partly")
  assert.equal(dominantKind(["cloudy", "clear", "clear", "cloudy"]), "cloudy")
  assert.equal(dominantKind([]), "overcast")
})
