import { computed, ref, shallowRef, type Ref } from "vue"
import { fetchForecast as defaultFetchForecast } from "../weather/api.ts"
import { DEFAULT_LOCALE, type Locale } from "../weather/i18n.ts"
import {
  loadCity as defaultLoadCity,
  loadForecast as defaultLoadForecast,
  saveCity as defaultSaveCity,
  saveForecast as defaultSaveForecast,
  type CachedForecast,
} from "../weather/storage.ts"
import { buildTodayView, type TodayView } from "../weather/today.ts"
import type { City, Forecast } from "../weather/types.ts"

export type ForecastStatus = "idle" | "loading" | "ready" | "error"
export type RefreshError = "offline" | "network" | null

export const DEFAULT_STALE_MS = 10 * 60_000

export interface UseForecastDeps {
  locale?: Readonly<Ref<Locale>>
  fetchForecast?: (city: City, signal?: AbortSignal) => Promise<Forecast>
  loadCity?: () => City | null
  saveCity?: (city: City) => boolean
  loadForecast?: (city: City) => CachedForecast | null
  saveForecast?: (city: City, forecast: Forecast, fetchedAt: number) => boolean
  now?: () => number
  isOnline?: () => boolean
}

export function useForecast(deps: UseForecastDeps = {}) {
  const activeLocale = deps.locale ?? ref<Locale>(DEFAULT_LOCALE)
  const getFetchForecast = deps.fetchForecast ?? defaultFetchForecast
  const getLoadCity = deps.loadCity ?? (() => defaultLoadCity())
  const getSaveCity = deps.saveCity ?? ((c: City) => defaultSaveCity(c))
  const getLoadForecast = deps.loadForecast ?? ((c: City) => defaultLoadForecast(c))
  const getSaveForecast =
    deps.saveForecast ?? ((c: City, f: Forecast, ts: number) => defaultSaveForecast(c, f, ts))
  const getNow = deps.now ?? (() => Date.now())
  const getIsOnline =
    deps.isOnline ??
    (() => (typeof navigator !== "undefined" && typeof navigator.onLine === "boolean" ? navigator.onLine : true))

  const city = ref<City | null>(getLoadCity())
  const forecast = shallowRef<Forecast | null>(null)
  const fetchedAt = ref<number | null>(null)
  const status = ref<ForecastStatus>("idle")
  const isRefreshing = ref(false)
  const refreshError = ref<RefreshError>(null)
  const storageWarning = ref(false)
  const now = ref<number>(getNow())

  const view = computed<TodayView | null>(() => {
    if (!forecast.value) return null
    return buildTodayView(forecast.value, now.value, city.value?.timezone, activeLocale.value)
  })

  let controller: AbortController | null = null

  function updateNow(): void {
    now.value = getNow()
  }

  async function load(force = false): Promise<void> {
    const currentCity = city.value
    if (!currentCity) return

    updateNow()

    controller?.abort()
    const ac = new AbortController()
    controller = ac

    if (forecast.value === null) {
      const cached = getLoadForecast(currentCity)
      if (cached) {
        forecast.value = cached.forecast
        fetchedAt.value = cached.fetchedAt
        status.value = "ready"
      }
    }

    if (!force && !getIsOnline()) {
      isRefreshing.value = false
      refreshError.value = "offline"
      status.value = forecast.value !== null ? "ready" : "error"
      return
    }

    refreshError.value = null
    isRefreshing.value = true
    if (forecast.value === null) {
      status.value = "loading"
    }

    try {
      const fresh = await getFetchForecast(currentCity, ac.signal)
      if (ac !== controller || ac.signal.aborted) return

      const ts = getNow()
      forecast.value = fresh
      fetchedAt.value = ts
      now.value = ts
      status.value = "ready"
      refreshError.value = null

      const saved = getSaveForecast(currentCity, fresh, ts)
      if (!saved) {
        storageWarning.value = true
      }
    } catch {
      if (ac !== controller || ac.signal.aborted) return

      refreshError.value = getIsOnline() ? "network" : "offline"
      status.value = forecast.value !== null ? "ready" : "error"
    } finally {
      if (ac === controller) {
        isRefreshing.value = false
      }
    }
  }

  function selectCity(nextCity: City): Promise<void> {
    const saved = getSaveCity(nextCity)
    storageWarning.value = !saved
    city.value = nextCity
    forecast.value = null
    fetchedAt.value = null
    refreshError.value = null
    status.value = "idle"
    return load()
  }

  function refreshIfStale(maxAgeMs = DEFAULT_STALE_MS): Promise<void> {
    if (!city.value) return Promise.resolve()
    updateNow()
    if (isRefreshing.value) return Promise.resolve()
    if (fetchedAt.value === null || refreshError.value !== null || now.value - fetchedAt.value >= maxAgeMs) {
      return load()
    }
    return Promise.resolve()
  }

  function dispose(): void {
    const current = controller
    controller = null
    current?.abort()
    isRefreshing.value = false
  }

  return {
    city,
    forecast,
    fetchedAt,
    status,
    isRefreshing,
    refreshError,
    storageWarning,
    now,
    view,
    load,
    selectCity,
    refreshIfStale,
    updateNow,
    dispose,
  }
}
