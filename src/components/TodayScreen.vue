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
      <div class="main-block">
        <div class="skel-bar skel-overline" />
        <div class="skel-bar skel-title" />
        <div class="skel-bar skel-title-sub" />
        <div class="skel-bar skel-line" />
      </div>
      <div class="skel-section">
        <div v-for="n in 4" :key="n" class="skel-bar skel-row" />
      </div>
      <div class="skel-section">
        <div v-for="n in 5" :key="n" class="skel-bar skel-row" />
      </div>
    </div>
  </template>

  <template v-else-if="status === 'error' && !view">
    <h1 class="sr-only">{{ t.weatherInAria(city.name) }}</h1>
    <div role="alert" class="error-block">
      <p class="muted error-text">
        {{ refreshError === "offline" ? t.offlineError : t.networkError }}
      </p>
      <button type="button" class="control retry-btn" @click="emit('retry')">
        {{ t.retry }}
      </button>
    </div>
  </template>

  <template v-else-if="view">
    <div class="main-block">
      <p class="muted overline">{{ t.todayOverline }}</p>
      <h1
        v-if="verdictText"
        class="verdict tabular-nums"
        :aria-label="verdictText.aria"
      >
        <span aria-hidden="true">
          {{ verdictText.headline }}
          <template v-if="verdictText.subline">
            <br /><span class="verdict-sub">{{ verdictText.subline }}</span>
          </template>
        </span>
      </h1>
      <h1 v-else class="sr-only">{{ t.weatherInAria(city.name) }}</h1>

      <p v-if="view.conditions" class="muted conditions">{{ view.conditions }}</p>

      <p
        v-if="statusText"
        class="muted status-line tabular-nums"
        :role="refreshError && !isRefreshing ? 'status' : undefined"
      >
        <span>{{ statusText }}</span>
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

    <table v-if="view.hasParts" class="parts-table tabular-nums">
      <caption class="sr-only">{{ t.partsCaption }}</caption>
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

    <section v-if="view.hours.length > 0" :aria-label="t.hourlyAria">
      <ul class="hours-list tabular-nums">
        <li
          v-for="hour in view.hours"
          :key="hour.id"
          class="hour-row"
          :class="{ 'is-current': hour.current }"
          :aria-current="hour.current ? 'true' : undefined"
        >
          <span class="hour-prefix" aria-hidden="true">{{ hour.current ? ">" : "" }}</span>
          <span class="hour-time">
            {{ hour.time }}<span v-if="hour.current" class="sr-only">{{ t.nowSuffix }}</span>
          </span>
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
          <span class="hour-label">{{ hour.label }}</span>
          <span
            v-if="hour.precipitation"
            class="hour-precip"
            :aria-label="t.precipChanceAria(hour.precipitation)"
          >
            {{ hour.precipitation }}
          </span>
        </li>
      </ul>
    </section>

    <section v-if="view.week.length > 0" :aria-label="t.weekAria">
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
          <span
            v-if="day.precipitation"
            class="day-precip"
            :aria-label="t.precipChanceAria(day.precipitation)"
          >
            {{ day.precipitation }}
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
        {{ t.dataAttribution }}
      </a>
    </footer>
  </template>
</template>

<style scoped>
.main-block {
  margin-bottom: 48px;
  min-height: 30vh;
}

.overline {
  margin: 0;
  font-size: 17px;
}

.verdict {
  font-size: clamp(28px, 8.5vw, 40px);
  text-transform: uppercase;
  font-weight: 500;
  line-height: 1.1;
  margin: 16px 0;
  overflow-wrap: break-word;
}

.verdict-sub {
  font-size: 17px;
  text-transform: none;
  font-weight: 400;
}

.conditions {
  font-size: 17px;
  margin: 0;
}

.status-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 12px 0 0;
  font-size: 13px;
  line-height: 1.3;
}

.status-retry {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 4px;
  margin: -12px 0;
  background: transparent;
  border: none;
  color: var(--text);
  font-size: 13px;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.parts-table {
  width: 100%;
  border-collapse: collapse;
  font-size: clamp(15px, 4.5vw, 17px);
  margin-bottom: 48px;
}

.parts-table th,
.parts-table td {
  padding: 8px 12px 8px 0;
  vertical-align: middle;
}

.parts-table td:last-child {
  padding-right: 0;
  text-align: right;
  white-space: nowrap;
}

.part-name {
  width: 24%;
  font-weight: 400;
  text-align: left;
}

.part-temp {
  width: 22%;
  white-space: nowrap;
}

.part-icon {
  width: 18%;
}

.part-delta {
  width: 36%;
}

.hours-list,
.week-list {
  list-style: none;
  padding: 0;
  margin: 0 0 48px 0;
  font-size: clamp(15px, 4.5vw, 17px);
}

.hour-row {
  display: grid;
  grid-template-columns: 12px 46px 24px 44px minmax(0, 1fr) 40px;
  align-items: center;
  gap: 8px;
  padding: 8px;
  margin: 0 -8px;
  border-radius: var(--radius-sm);
}

.hour-row.is-current {
  font-weight: 500;
  background: rgba(255, 255, 255, 0.05);
}

.hour-prefix {
  text-align: center;
}

.hour-icon,
.day-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.hour-temp {
  text-align: right;
  white-space: nowrap;
}

.hour-label {
  min-width: 0;
  overflow-wrap: break-word;
}

.hour-precip,
.day-precip {
  color: var(--muted);
  text-align: right;
  white-space: nowrap;
}

.day-row {
  display: grid;
  grid-template-columns: 100px minmax(0, 1fr) 24px 40px;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
}

.day-date,
.day-range {
  white-space: nowrap;
}

.error-block {
  font-size: 17px;
}

.error-text {
  margin: 0;
}

.skeleton {
  display: block;
}

.skel-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 48px;
}

.skel-bar {
  background: var(--surface);
  border-radius: 6px;
  animation: pulse 1.4s ease-in-out infinite;
}

.skel-overline {
  width: 120px;
  height: 18px;
}

.skel-title {
  width: 85%;
  height: 40px;
  margin-top: 16px;
}

.skel-title-sub {
  width: 45%;
  height: 22px;
  margin-top: 10px;
}

.skel-line {
  width: 70%;
  height: 18px;
  margin-top: 18px;
}

.skel-row {
  width: 100%;
  height: 24px;
}

.footer {
  margin-top: 36px;
}

.footer-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: 13px;
  text-decoration: none;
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
    grid-template-columns: 10px 42px 24px 40px minmax(0, 1fr) 36px;
    gap: 6px;
  }

  .day-row {
    grid-template-columns: 90px minmax(0, 1fr) 24px 36px;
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
