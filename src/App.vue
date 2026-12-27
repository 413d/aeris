<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue"
import CitySearch from "./components/CitySearch.vue"
import TodayScreen from "./components/TodayScreen.vue"
import { useForecast } from "./composables/useForecast"
import { useLocale } from "./composables/useLocale"
import { MESSAGES, normalizeLocale } from "./weather/i18n"
import { cityLabel } from "./weather/storage"
import type { City } from "./weather/types"

const { locale, setLocale } = useLocale()
const t = computed(() => MESSAGES[locale.value].ui)

const {
  city,
  fetchedAt,
  status,
  isRefreshing,
  refreshError,
  storageWarning,
  view,
  load,
  selectCity,
  refreshIfStale,
  updateNow,
  dispose,
} = useForecast({ locale })

const searchOpen = ref(false)
const cityPillRef = ref<HTMLButtonElement | null>(null)
const swRegistration = ref<ServiceWorkerRegistration | null>(null)
const swUpdating = ref(false)

let minuteTimer: number | null = null

async function closeSearch(restoreFocus = true): Promise<void> {
  if (city.value === null) return
  searchOpen.value = false
  if (restoreFocus) {
    await nextTick()
    cityPillRef.value?.focus()
  }
}

function toggleSearch(): void {
  if (searchOpen.value) {
    void closeSearch(true)
  } else {
    searchOpen.value = true
  }
}

async function onCityChosen(newCity: City): Promise<void> {
  searchOpen.value = false
  const pending = selectCity(newCity)
  await nextTick()
  cityPillRef.value?.focus()
  await pending
}

function onLocaleChange(e: Event): void {
  const next = normalizeLocale((e.target as HTMLSelectElement).value)
  if (!next) return
  if (!setLocale(next)) {
    storageWarning.value = true
  }
}

function applySwUpdate(): void {
  const waiting = swRegistration.value?.waiting
  if (!waiting || swUpdating.value) return
  swUpdating.value = true

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        window.location.reload()
      },
      { once: true },
    )
  }

  waiting.postMessage({ type: "SKIP_WAITING" })
}

function onVisibilityChange(): void {
  if (document.visibilityState !== "visible") return
  updateNow()
  void refreshIfStale()
}

function onOnline(): void {
  void refreshIfStale()
}

function onSwUpdate(e: Event): void {
  const detail = (e as CustomEvent<ServiceWorkerRegistration | undefined>).detail
  if (detail?.waiting) {
    swRegistration.value = detail
  }
}

onMounted(() => {
  if (city.value) {
    void load()
  } else {
    searchOpen.value = true
  }

  document.addEventListener("visibilitychange", onVisibilityChange)
  window.addEventListener("online", onOnline)
  window.addEventListener("aeris:sw-update", onSwUpdate)
  minuteTimer = window.setInterval(() => {
    updateNow()
  }, 60_000)
})

onUnmounted(() => {
  document.removeEventListener("visibilitychange", onVisibilityChange)
  window.removeEventListener("online", onOnline)
  window.removeEventListener("aeris:sw-update", onSwUpdate)
  if (minuteTimer !== null) {
    clearInterval(minuteTimer)
    minuteTimer = null
  }
  dispose()
})
</script>

<template>
  <main class="screen">
    <div v-if="swRegistration" class="sw-banner" role="status">
      <span class="muted">{{ t.swUpdateAvailable }}</span>
      <button
        type="button"
        class="control control--pill sw-btn"
        :disabled="swUpdating"
        @click="applySwUpdate"
      >
        {{ swUpdating ? t.swUpdating : t.swUpdate }}
      </button>
    </div>

    <p v-if="storageWarning" class="muted storage-notice" role="status">
      {{ t.storageWarning }}
    </p>

    <header class="header">
      <button
        v-if="city"
        ref="cityPillRef"
        type="button"
        class="control control--pill city-pill"
        :aria-expanded="searchOpen"
        :title="cityLabel(city)"
        :aria-label="t.changeCityAria(cityLabel(city))"
        @click.stop="toggleSearch"
      >
        <span class="city-pill-name">{{ city.name }}</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          class="city-pill-chevron"
          :class="{ 'is-open': searchOpen }"
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      <div class="header-actions">
        <div class="lang-wrap" @click.stop>
          <select
            :value="locale"
            class="control control--pill lang-select"
            :aria-label="t.localeLabel"
            @change="onLocaleChange"
          >
            <option value="en">{{ t.localeOptions.en }}</option>
            <option value="ru">{{ t.localeOptions.ru }}</option>
          </select>
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            class="lang-chevron"
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </div>

        <button
          v-if="city"
          type="button"
          class="control control--pill refresh-btn"
          :aria-label="t.refreshForecastAria"
          :aria-busy="isRefreshing ? 'true' : undefined"
          :disabled="isRefreshing"
          @click="load(true)"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            class="refresh-icon"
            :class="{ 'is-spinning': isRefreshing }"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
        </button>
      </div>
    </header>

    <CitySearch
      v-if="!city || searchOpen"
      :closable="city !== null"
      :locale="locale"
      @select="onCityChosen"
      @close="closeSearch(true)"
    />

    <div
      v-if="city"
      class="today-wrap"
      :class="{ 'is-dimmed': searchOpen }"
      :aria-hidden="searchOpen ? 'true' : undefined"
      :inert="searchOpen"
    >
      <TodayScreen
        :city="city"
        :locale="locale"
        :view="view"
        :status="status"
        :is-refreshing="isRefreshing"
        :refresh-error="refreshError"
        :fetched-at="fetchedAt"
        @retry="load(true)"
      />
    </div>
  </main>
</template>

<style scoped>
.sw-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  margin-bottom: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 14px;
}

.sw-btn {
  padding: 0 14px;
  font-size: 14px;
  flex-shrink: 0;
}

.storage-notice {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.4;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 40px;
}

.city-pill {
  min-width: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: auto;
}

.lang-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.lang-select {
  appearance: none;
  -webkit-appearance: none;
  padding: 0 30px 0 14px;
  font-size: 15px;
}

.lang-select option {
  background: var(--surface);
  color: var(--text);
}

.lang-chevron {
  position: absolute;
  right: 10px;
  color: var(--muted);
  pointer-events: none;
}

.city-pill-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.city-pill-chevron {
  flex-shrink: 0;
  color: var(--muted);
  transition: transform 150ms ease;
}

.city-pill-chevron.is-open {
  transform: rotate(180deg);
}

.refresh-btn {
  width: var(--control-height);
  padding: 0;
  flex-shrink: 0;
}

.refresh-icon.is-spinning {
  animation: spin 0.9s linear infinite;
}

.today-wrap {
  transition: opacity 150ms ease;
}

.today-wrap.is-dimmed {
  opacity: 0.2;
  pointer-events: none;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .city-pill-chevron,
  .today-wrap {
    transition: none;
  }

  .refresh-icon.is-spinning {
    animation: none;
  }
}
</style>
