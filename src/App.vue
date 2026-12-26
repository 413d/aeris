<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { loadCity, saveCity } from './weather/storage'
import type { City } from './weather/types'
import { fetchForecast } from './weather/api'
import { buildTodayView, type TodayView } from './weather/today'
import { skyLabel } from './weather/codes'
import WeatherIcon from './components/WeatherIcon.vue'
import CitySearch from './components/CitySearch.vue'

type LoadState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; view: TodayView }

const city = ref<City | null>(null)
const state = ref<LoadState>({ kind: "loading" })
const searchOpen = ref(false)

let controller: AbortController | null = null

async function load() {
  if (!city.value) return
  controller?.abort()
  const ac = new AbortController()
  controller = ac

  state.value = { kind: "loading" }
  try {
    const forecast = await fetchForecast(city.value, ac.signal)
    if (ac.signal.aborted) return
    state.value = { kind: "ready", view: buildTodayView(forecast, Date.now()) }
  } catch (e) {
    if (ac.signal.aborted) return
    state.value = { kind: "error" }
  }
}

function onCityChosen(newCity: City) {
  saveCity(newCity)
  city.value = newCity
  searchOpen.value = false
  load()
}

function onSearchClose() {
  if (city.value !== null) {
    searchOpen.value = false
  }
}

onMounted(() => {
  const loaded = loadCity()
  if (loaded) {
    city.value = loaded
    load()
  } else {
    searchOpen.value = true
  }
})
onUnmounted(() => {
  controller?.abort()
})
</script>

<template>
  <main class="screen">
    <header class="header" v-if="city">
      <button class="city-pill" @click.stop="searchOpen = true">{{ city.name }}</button>
    </header>

    <div v-if="!city || searchOpen">
      <CitySearch
        :autofocus="!city"
        @select="onCityChosen"
        @close="onSearchClose"
      />
    </div>
    
    <template v-if="city">
      <template v-if="state.kind === 'loading'">
        <p class="muted">Загружаю…</p>
      </template>

      <template v-else-if="state.kind === 'error'">
        <p class="muted">Не удалось загрузить погоду.</p>
        <button class="retry-btn" @click="load">Повторить</button>
      </template>

      <template v-else-if="state.kind === 'ready'">
        <div class="main-block">
          <p class="muted">Погода сегодня:</p>
          <h1 v-if="state.view.verdict" class="verdict">
            <template v-if="state.view.verdict.kind === 'same'">
              ПРИМЕРНО КАК ВЧЕРА.
            </template>
            <template v-else>
              НА {{ state.view.verdict.degrees }}° {{ state.view.verdict.kind === 'warmer' ? 'ТЕПЛЕЕ,' : 'ХОЛОДНЕЕ,' }}<br>
              <span class="verdict-sub">чем вчера.</span>
            </template>
          </h1>
          <p class="muted conditions">{{ state.view.conditions }}</p>
        </div>

        <table class="parts-table" v-if="state.view.parts.length > 0">
          <tbody>
            <tr v-for="part in state.view.parts" :key="part.name">
              <td class="part-name">{{ part.name }}</td>
              <td class="part-temp">{{ part.temp ?? '—' }}</td>
              <td class="part-icon">
                <WeatherIcon :kind="part.kind" />
                <span class="sr-only">{{ skyLabel(part.kind) }}</span>
              </td>
              <td class="part-delta">
                <template v-if="part.delta">
                  <span aria-hidden="true">{{ part.delta.text }}</span>
                  <span class="sr-only">{{ part.delta.aria }}</span>
                </template>
                <template v-else>
                  —
                </template>
              </td>
            </tr>
          </tbody>
        </table>

        <ul class="hours-list" v-if="state.view.hours.length > 0">
          <li v-for="hour in state.view.hours" :key="hour.time" class="hour-row" :aria-current="hour.current ? 'true' : undefined">
            <span class="hour-prefix" aria-hidden="true">{{ hour.current ? '>' : '' }}</span>
            <span class="hour-time">{{ hour.time }}</span>
            <WeatherIcon :kind="hour.kind" />
            <span class="hour-temp">{{ hour.temp ?? '—' }}</span>
            <span class="hour-label">{{ hour.label }}</span>
            <span class="hour-precip" v-if="hour.precipitation">{{ hour.precipitation }}</span>
          </li>
        </ul>

        <ul class="week-list" v-if="state.view.week.length > 0">
          <li v-for="day in state.view.week" :key="day.dateLabel" class="day-row">
            <span class="day-date">{{ day.dateLabel }}</span>
            <span class="day-range">{{ day.range ?? '—' }}</span>
            <span class="day-icon">
              <WeatherIcon :kind="day.kind" />
              <span class="sr-only">{{ skyLabel(day.kind) }}</span>
            </span>
            <span class="day-precip" v-if="day.precipitation">{{ day.precipitation }}</span>
          </li>
        </ul>

        <footer class="footer">
          <a href="https://open-meteo.com/" class="muted text-small">Данные: Open-Meteo</a>
        </footer>
      </template>
    </template>
  </main>
</template>

<style scoped>
.header {
  margin-bottom: 48px;
}
.city-pill {
  background: var(--pill);
  color: inherit;
  border: none;
  border-radius: 22px;
  min-height: 44px;
  padding: 0 16px;
  font-size: 17px;
  cursor: pointer;
}
.main-block {
  margin-bottom: 48px;
  min-height: 30vh;
}
.verdict {
  font-size: 40px;
  text-transform: uppercase;
  font-weight: 500;
  line-height: 1.1;
  margin: 16px 0;
}
.verdict-sub {
  font-size: 17px;
  text-transform: none;
  font-weight: 400;
}
.conditions {
  font-size: 17px;
}
.parts-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 17px;
  margin-bottom: 48px;
}
.parts-table td {
  padding: 8px 16px 8px 0;
  vertical-align: middle;
}
.parts-table td:last-child {
  padding-right: 0;
}
.part-name {
  width: 25%;
}
.part-temp {
  width: 20%;
}
.part-icon {
  width: 20%;
}
.part-delta {
  width: 35%;
}

.hours-list, .week-list {
  list-style: none;
  padding: 0;
  margin: 0 0 48px 0;
  font-size: 17px;
}
.hour-row, .day-row {
  display: flex;
  align-items: center;
  padding: 8px 0;
  gap: 16px;
}
.hour-prefix {
  width: 16px;
  flex-shrink: 0;
  text-align: center;
}
.hour-time {
  width: 50px;
  flex-shrink: 0;
}
.hour-temp {
  width: 60px;
  flex-shrink: 0;
}
.day-date, .day-range {
  flex-shrink: 0;
  white-space: nowrap;
}
.hour-label {
  flex-grow: 1;
}
.day-icon {
  flex-grow: 1;
  display: flex;
}
.hour-precip, .day-precip {
  color: var(--muted);
  flex-shrink: 0;
}

.retry-btn {
  background: var(--pill);
  color: inherit;
  border: none;
  border-radius: 8px;
  min-height: 44px;
  padding: 0 16px;
  font-size: 17px;
  cursor: pointer;
  margin-top: 16px;
}
.footer {
  margin-top: 48px;
}
.text-small {
  font-size: 13px;
  text-decoration: none;
}
</style>
