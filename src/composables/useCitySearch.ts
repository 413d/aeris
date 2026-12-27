import { ref, watch, type Ref } from "vue"
import { searchCities as defaultSearchCities } from "../weather/api.ts"
import { DEFAULT_LOCALE, type Locale } from "../weather/i18n.ts"
import type { City } from "../weather/types.ts"

export type CitySearchKind = "idle" | "loading" | "empty" | "error" | "results"

export interface CitySearchState {
  kind: CitySearchKind
  cities: City[]
  activeIndex: number
  previousCities: City[]
}

export interface UseCitySearchDeps {
  locale?: Readonly<Ref<Locale>>
  searchCities?: (query: string, signal?: AbortSignal, locale?: Locale) => Promise<City[]>
  debounceMs?: number
}

const IDLE_STATE: CitySearchState = {
  kind: "idle",
  cities: [],
  activeIndex: -1,
  previousCities: [],
}

export function useCitySearch(deps: UseCitySearchDeps = {}) {
  const activeLocale = deps.locale ?? ref<Locale>(DEFAULT_LOCALE)
  const runSearch = deps.searchCities ?? defaultSearchCities
  const debounceMs = deps.debounceMs ?? 300

  const query = ref("")
  const state = ref<CitySearchState>({ ...IDLE_STATE })

  let timer: ReturnType<typeof setTimeout> | null = null
  let controller: AbortController | null = null

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function abortInFlight(): void {
    const current = controller
    controller = null
    current?.abort()
  }

  async function performSearch(text: string): Promise<void> {
    clearTimer()
    abortInFlight()

    const ac = new AbortController()
    controller = ac

    const previousCities =
      state.value.kind === "results" ? state.value.cities : state.value.previousCities
    state.value = {
      kind: "loading",
      cities: [],
      activeIndex: -1,
      previousCities,
    }

    try {
      const list = await runSearch(text, ac.signal, activeLocale.value)
      if (ac !== controller || ac.signal.aborted) return

      if (list.length > 0) {
        state.value = {
          kind: "results",
          cities: list,
          activeIndex: -1,
          previousCities: [],
        }
      } else {
        state.value = {
          kind: "empty",
          cities: [],
          activeIndex: -1,
          previousCities: [],
        }
      }
    } catch {
      if (ac !== controller || ac.signal.aborted) return
      state.value = {
        kind: "error",
        cities: [],
        activeIndex: -1,
        previousCities: state.value.previousCities,
      }
    }
  }

  function onInput(next?: string | Event): void {
    if (typeof next === "string") {
      query.value = next
    }
    const text = query.value.trim()
    clearTimer()

    if (text.length < 2) {
      abortInFlight()
      state.value = { ...IDLE_STATE }
      return
    }

    timer = setTimeout(() => {
      timer = null
      void performSearch(text)
    }, debounceMs)
  }

  function retry(): Promise<void> {
    const text = query.value.trim()
    if (text.length < 2) return Promise.resolve()
    return performSearch(text)
  }

  function moveActive(delta: number): void {
    if (state.value.kind !== "results" || state.value.cities.length === 0) return
    if (delta === 0) return
    const len = state.value.cities.length
    const current = state.value.activeIndex
    const next =
      current < 0
        ? delta > 0
          ? 0
          : len - 1
        : (((current + delta) % len) + len) % len
    state.value = {
      ...state.value,
      activeIndex: next,
    }
  }

  function selectActive(): City | null {
    if (state.value.kind !== "results") return null
    const idx = state.value.activeIndex
    if (idx < 0 || idx >= state.value.cities.length) return null
    return state.value.cities[idx] ?? null
  }

  const stopLocaleWatch = watch(
    activeLocale,
    () => {
      const text = query.value.trim()
      if (text.length < 2) return
      if (
        state.value.kind === "results" ||
        state.value.kind === "empty" ||
        state.value.kind === "loading"
      ) {
        void performSearch(text)
      }
    },
    { flush: "sync" },
  )

  function dispose(): void {
    stopLocaleWatch()
    clearTimer()
    abortInFlight()
  }

  return {
    query,
    state,
    onInput,
    retry,
    moveActive,
    selectActive,
    dispose,
  }
}
