<script setup lang="ts">
import { computed } from "vue"
import type { ForecastStatus, RefreshError } from "../composables/useForecast"
import { verdictDisplay } from "../weather/headline"
import { MESSAGES, type Locale } from "../weather/i18n"
import type { TodayView } from "../weather/today"
import type { City } from "../weather/types"
import WeatherIcon from "./WeatherIcon.vue"

const props = defineProps<{
  city: City
  locale: Locale
  view: TodayView | null
  status: ForecastStatus
  isRefreshing: boolean
  refreshError: RefreshError
  fetchedAt: number | null
}>()

const emit = defineEmits<{
  (e: "retry"): void
}>()

const t = computed(() => MESSAGES[props.locale].ui)

const verdictText = computed(() => {
  if (!props.view?.verdict) return null
  return verdictDisplay(props.view.verdict, props.locale)
})

const updatedAtLabel = computed(() => {
  if (props.fetchedAt === null) return null
  return new Intl.DateTimeFormat(t.value.timeLocale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(props.fetchedAt)
})

const statusText = computed(() => {
  const time = updatedAtLabel.value
  if (props.isRefreshing) {
    return time ? t.value.updatingWithTime(time) : t.value.updating
  }
  if (props.refreshError === "offline") {
    return time ? t.value.offlineWithTime(time) : t.value.offline
  }
  if (props.refreshError === "network") {
    return time ? t.value.refreshErrorWithTime(time) : t.value.refreshError
  }
  return time ? t.value.updatedAt(time) : null
})
</script>

<template>
  <template v-if="status === 'loading' && !view">
    <h1 class="sr-only">{{ t.weatherInAria(city.name) }}</h1>
    <div class="skeleton" aria-busy="true">
      <p role="status" class="sr-only">{{ t.loadingForecast }}</p>
      <div class="skel-hero">
        <div class="skel-bar skel-label" />
        <div class="skel-bar skel-title" />
        <div class="skel-bar skel-title-sub" />
        <div class="skel-bar skel-line" />
      </div>
      <div class="skel-section">
        <div v-for="n in 4" :key="n" class="skel-bar skel-row" />
      </div>
      <div class="skel-section">
        <div v-for="n in 4" :key="n" class="skel-bar skel-row" />
      </div>
    </div>
  </template>

  <template v-else-if="status === 'error' && !view">
    <h1 class="sr-only">{{ t.weatherInAria(city.name) }}</h1>
    <div class="error-block">
      <p role="alert" class="muted error-text">
        {{ refreshError === "offline" ? t.offlineError : t.networkError }}
      </p>
      <button type="button" class="control retry-btn" @click="emit('retry')">
        {{ t.retry }}
      </button>
    </div>
  </template>

  <template v-else-if="view">
    <div class="hero">
      <p class="hero-label">{{ t.todayOverline }}</p>
      <h1 v-if="verdictText" class="verdict" :aria-label="verdictText.aria">
        <span aria-hidden="true">
          {{ verdictText.headline }}
          <template v-if="verdictText.subline">
            <br /><span class="verdict-sub">{{ verdictText.subline }}</span>
          </template>
        </span>
      </h1>
      <h1 v-else class="sr-only">{{ t.weatherInAria(city.name) }}</h1>

      <p v-if="view.conditions" class="conditions">{{ view.conditions }}</p>

      <p v-if="statusText" class="status-line tabular-nums">
        <span role="status">{{ statusText }}</span>
        <button
          v-if="refreshError && !isRefreshing"
          type="button"
          class="status-retry"
          @click="emit('retry')"
        >
          {{ t.retry }}
        </button>
      </p>
    </div>

    <section v-if="view.hasParts" class="block" aria-labelledby="parts-title">
      <h2 id="parts-title" class="sr-only">{{ t.partsHeading }}</h2>
      <table class="parts-table">
        <caption class="sr-only">{{ t.partsCaption }}</caption>
        <thead>
          <tr>
            <th scope="col"><span class="sr-only">{{ t.partColumn }}</span></th>
            <th scope="col"><span class="sr-only">{{ t.tempColumn }}</span></th>
            <th scope="col"><span class="sr-only">{{ t.conditionsColumn }}</span></th>
            <th scope="col"><span class="sr-only">{{ t.deltaColumn }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="part in view.parts" :key="part.key">
            <th scope="row" class="part-name">{{ part.name }}</th>
            <td class="part-temp">
              <template v-if="part.temp">{{ part.temp }}</template>
              <template v-else>
                <span aria-hidden="true">—</span>
                <span class="sr-only">{{ t.noData }}</span>
              </template>
            </td>
            <td class="part-icon">
              <WeatherIcon v-if="part.kind" :kind="part.kind" :locale="locale" />
              <template v-else>
                <span aria-hidden="true">—</span>
                <span class="sr-only">{{ t.noData }}</span>
              </template>
            </td>
            <td class="part-delta">
              <template v-if="part.delta">
                <span aria-hidden="true">{{ part.delta.text }}</span>
                <span class="sr-only">{{ part.delta.aria }}</span>
              </template>
              <template v-else>
                <span aria-hidden="true">—</span>
                <span class="sr-only">{{ t.noData }}</span>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-if="view.hours.length > 0" class="block" aria-labelledby="hours-title">
      <h2 id="hours-title" class="block-title">{{ t.hourlyAria }}</h2>
      <ul class="hours-list tabular-nums">
        <li
          v-for="hour in view.hours"
          :key="hour.id"
          class="hour-row"
          :class="{ 'is-current': hour.current }"
          :aria-current="hour.current ? 'true' : undefined"
        >
          <span class="hour-time">{{ hour.time }}</span>
          <span class="hour-icon">
            <WeatherIcon :kind="hour.kind" :locale="locale" decorative />
          </span>
          <span class="hour-temp">
            <template v-if="hour.temp">{{ hour.temp }}</template>
            <template v-else>
              <span aria-hidden="true">—</span>
              <span class="sr-only">{{ t.noData }}</span>
            </template>
          </span>
          <span class="hour-label">
            <span v-if="hour.current" class="now-tag">{{ t.nowLabel }}</span>
            {{ hour.label }}
          </span>
          <span v-if="hour.precipitation" class="hour-precip">
            <span aria-hidden="true">{{ hour.precipitation }}</span>
            <span class="sr-only">{{ t.precipChanceAria(hour.precipitation) }}</span>
          </span>
        </li>
      </ul>
    </section>

    <section v-if="view.week.length > 0" class="block" aria-labelledby="week-title">
      <h2 id="week-title" class="block-title">{{ t.weekAria }}</h2>
      <ul class="week-list tabular-nums">
        <li v-for="day in view.week" :key="day.date" class="day-row">
          <span class="day-date">{{ day.dateLabel }}</span>
          <span class="day-range">
            <template v-if="day.range">{{ day.range }}</template>
            <template v-else>
              <span aria-hidden="true">—</span>
              <span class="sr-only">{{ t.noData }}</span>
            </template>
          </span>
          <span class="day-icon">
            <WeatherIcon :kind="day.kind" :locale="locale" />
          </span>
          <span v-if="day.precipitation" class="day-precip">
            <span aria-hidden="true">{{ day.precipitation }}</span>
            <span class="sr-only">{{ t.precipChanceAria(day.precipitation) }}</span>
          </span>
        </li>
      </ul>
    </section>

    <footer class="footer">
      <a
        href="https://open-meteo.com/"
        target="_blank"
        rel="noopener noreferrer"
        class="muted text-small footer-link"
      >
        {{ t.dataPrefix }} <span translate="no">Open-Meteo</span>
      </a>
    </footer>
  </template>
</template>

<style scoped>
.hero {
  margin-bottom: 56px;
}

.hero-label {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 300;
  line-height: 1.5;
  color: var(--text);
}

.verdict {
  margin: 0 0 18px;
  font-size: clamp(24px, 7.2vw, 30px);
  font-weight: 400;
  line-height: 1.3;
  letter-spacing: -0.02em;
  color: var(--text);
  overflow-wrap: break-word;
  text-wrap: balance;
}

.verdict-sub {
  display: inline-block;
  margin-top: 4px;
  font-size: 15px;
  font-weight: 300;
  line-height: 1.5;
  letter-spacing: 0;
  color: var(--muted);
}

.conditions {
  margin: 0;
  font-size: 15px;
  font-weight: 300;
  line-height: 1.6;
  color: var(--muted);
  text-wrap: pretty;
}

.status-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 12px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
}

.status-retry {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 4px;
  margin: -14px 0;
  background: transparent;
  border: none;
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.status-retry:hover {
  color: var(--text);
}

.block {
  margin-bottom: 48px;
}

.block-title {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.parts-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 15px;
  font-weight: 300;
}

.parts-table thead th {
  height: 0;
  padding: 0;
  border: 0;
  line-height: 0;
}

.parts-table thead th:nth-child(1),
.parts-table tbody th.part-name {
  width: 30%;
}

.parts-table thead th:nth-child(2),
.part-temp {
  width: 16%;
}

.parts-table thead th:nth-child(3),
.part-icon {
  width: 10%;
}

.parts-table thead th:nth-child(4),
.part-delta {
  width: 44%;
}

.parts-table tbody th,
.parts-table tbody td {
  padding: 10px 0;
  vertical-align: middle;
  font-weight: 300;
}

.parts-table tbody th.part-name {
  padding-right: 12px;
  text-align: left;
  color: var(--text);
}

.part-temp {
  text-align: left;
  white-space: nowrap;
  color: var(--text);
}

.part-icon {
  text-align: left;
  color: var(--text);
}

.part-delta {
  text-align: right;
  white-space: nowrap;
  color: var(--muted);
}

.hours-list,
.week-list {
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 15px;
  font-weight: 300;
}

.hour-row {
  display: grid;
  grid-template-columns: 42px 26px 44px minmax(0, 1fr) 32px;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
}

.hour-time {
  color: var(--muted);
  white-space: nowrap;
}

.hour-icon,
.day-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text);
}

.hour-temp {
  text-align: right;
  white-space: nowrap;
  color: var(--text);
}

.hour-label {
  min-width: 0;
  overflow-wrap: break-word;
  color: var(--muted);
}

.hour-row.is-current .hour-time,
.hour-row.is-current .hour-temp,
.hour-row.is-current .hour-label {
  color: var(--text);
}

.now-tag {
  display: inline-block;
  margin-right: 6px;
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.hour-precip,
.day-precip {
  color: var(--muted);
  text-align: right;
  white-space: nowrap;
}

.day-row {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr) 26px 32px;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
}

.day-date,
.day-range {
  white-space: nowrap;
  color: var(--text);
}

.error-block {
  font-size: 15px;
  line-height: 1.6;
}

.error-text {
  margin: 0;
}

.skeleton {
  display: block;
}

.skel-hero {
  margin-bottom: 48px;
}

.skel-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 44px;
}

.skel-bar {
  background: var(--surface);
  border-radius: 6px;
  animation: pulse 1.4s ease-in-out infinite;
}

.skel-label {
  width: 140px;
  height: 16px;
  margin-bottom: 12px;
}

.skel-title {
  width: 85%;
  height: 30px;
}

.skel-title-sub {
  width: 42%;
  height: 20px;
  margin-top: 10px;
}

.skel-line {
  width: 65%;
  height: 16px;
  margin-top: 20px;
}

.skel-row {
  width: 100%;
  height: 20px;
}

.footer {
  margin-top: 24px;
}

.footer-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: 12px;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}

.footer-link:hover {
  color: var(--text);
  text-decoration: underline;
  text-underline-offset: 3px;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.45;
  }
  50% {
    opacity: 0.85;
  }
}

@media (max-width: 359px) {
  .hour-row {
    grid-template-columns: 38px 24px 40px minmax(0, 1fr) 28px;
    gap: 6px;
  }

  .day-row {
    grid-template-columns: 78px minmax(0, 1fr) 24px 28px;
    gap: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skel-bar {
    animation: none;
    opacity: 0.6;
  }
}
</style>
