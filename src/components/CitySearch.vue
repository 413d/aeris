<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, toRef } from "vue"
import { useCitySearch } from "../composables/useCitySearch"
import { MESSAGES, type Locale } from "../weather/i18n"
import { cityLabel } from "../weather/storage"
import type { City } from "../weather/types"

const props = defineProps<{
  closable?: boolean
  locale: Locale
}>()

const emit = defineEmits<{
  (e: "select", city: City): void
  (e: "close"): void
}>()

const t = computed(() => MESSAGES[props.locale].ui)
const { query, state, onInput, retry, moveActive, selectActive, dispose } = useCitySearch({
  locale: toRef(props, "locale"),
})

const inputRef = ref<HTMLInputElement | null>(null)
const rootRef = ref<HTMLElement | null>(null)

const displayedCities = computed<City[]>(() => {
  if (state.value.kind === "results") return state.value.cities
  if (state.value.kind === "loading" && state.value.previousCities.length > 0) {
    return state.value.previousCities
  }
  return []
})

const isExpanded = computed(() => displayedCities.value.length > 0)

const activeOptionId = computed(() => {
  if (state.value.kind !== "results") return undefined
  const idx = state.value.activeIndex
  if (idx < 0 || idx >= state.value.cities.length) return undefined
  return optionId(idx)
})

function optionId(index: number): string {
  return `city-option-${index}`
}

function isOptionActive(index: number): boolean {
  return state.value.kind === "results" && state.value.activeIndex === index
}

function cityOptionKey(c: City): string | number {
  return c.id ?? `${c.latitude},${c.longitude}`
}

function onClickOutside(e: MouseEvent): void {
  if (e.target instanceof Node && rootRef.value?.contains(e.target)) return
  emit("close")
}

function onDocumentKeydown(e: KeyboardEvent): void {
  if (e.key === "Escape") {
    e.preventDefault()
    emit("close")
  }
}

function onInputKeydown(e: KeyboardEvent): void {
  if (e.key === "ArrowDown") {
    e.preventDefault()
    moveActive(1)
    return
  }
  if (e.key === "ArrowUp") {
    e.preventDefault()
    moveActive(-1)
    return
  }
  if (e.key === "Enter") {
    const selected = selectActive()
    if (selected) {
      e.preventDefault()
      emit("select", selected)
      return
    }
    if (
      query.value.trim().length >= 2 &&
      (state.value.kind === "idle" || state.value.kind === "error")
    ) {
      e.preventDefault()
      void retry()
    }
  }
}

onMounted(() => {
  // Start screen stays calm on phones; focus only when search was opened from the header.
  if (props.closable) {
    inputRef.value?.focus()
  }
  document.addEventListener("click", onClickOutside)
  document.addEventListener("keydown", onDocumentKeydown)
})

onUnmounted(() => {
  dispose()
  document.removeEventListener("click", onClickOutside)
  document.removeEventListener("keydown", onDocumentKeydown)
})
</script>

<template>
  <div id="city-search" ref="rootRef" class="city-search">
    <div class="input-wrap">
      <div class="input-field">
        <svg
          class="search-icon"
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="8.5" cy="8.5" r="5.75" />
          <path d="M13 13l4 4" />
        </svg>
        <label for="city-input" class="sr-only">{{ t.cityLabelSr }}</label>
        <input
          id="city-input"
          ref="inputRef"
          v-model="query"
          name="city"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="words"
          spellcheck="false"
          role="combobox"
          :aria-expanded="isExpanded"
          aria-controls="city-results"
          aria-autocomplete="list"
          :aria-activedescendant="activeOptionId"
          :placeholder="t.cityPlaceholder"
          class="city-input"
          @input="onInput"
          @keydown="onInputKeydown"
        />
      </div>
      <button
        v-if="closable"
        type="button"
        class="control control--pill cancel-btn"
        @click="emit('close')"
      >
        {{ t.cancel }}
      </button>
    </div>

    <p
      v-if="state.kind === 'loading' && displayedCities.length === 0"
      role="status"
      class="muted message"
    >
      {{ t.searching }}
    </p>

    <p v-else-if="state.kind === 'empty'" role="status" class="muted message">
      {{ t.nothingFound }}
    </p>

    <div v-else-if="state.kind === 'error'" class="message">
      <p role="alert" class="muted error-text">{{ t.searchError }}</p>
      <button type="button" class="control retry-btn" @click="retry">{{ t.retry }}</button>
    </div>

    <span
      v-if="state.kind === 'loading' && displayedCities.length > 0"
      role="status"
      class="sr-only"
    >
      {{ t.searching }}
    </span>

    <ul
      v-show="displayedCities.length > 0"
      id="city-results"
      role="listbox"
      :aria-label="t.searchResultsAria"
      :aria-busy="state.kind === 'loading' ? 'true' : undefined"
      class="results-list"
      :class="{ 'is-loading': state.kind === 'loading' }"
    >
      <li
        v-for="(c, index) in displayedCities"
        :key="cityOptionKey(c)"
        role="presentation"
      >
        <button
          :id="optionId(index)"
          type="button"
          role="option"
          :aria-selected="isOptionActive(index)"
          class="control result-btn"
          :class="{ 'is-active': isOptionActive(index) }"
          @click="emit('select', c)"
        >
          {{ cityLabel(c) }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.city-search {
  margin-bottom: 36px;
}

.input-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.input-field {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
}

.search-icon {
  position: absolute;
  top: 50%;
  left: 15px;
  color: var(--muted);
  pointer-events: none;
  transform: translateY(-50%);
}

.city-input {
  width: 100%;
  min-height: 48px;
  padding: 0 16px 0 42px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 16px;
  font-size: 15px;
  font-weight: 300;
  line-height: 1.2;
}

.city-input::placeholder {
  color: var(--muted);
}

.cancel-btn {
  flex-shrink: 0;
  padding: 0 12px;
}

.message {
  margin: 0;
  font-size: 14px;
  font-weight: 300;
  line-height: 1.55;
}

.error-text {
  margin: 0;
}

.results-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: opacity 150ms ease;
}

.results-list.is-loading {
  opacity: 0.55;
}

.result-btn {
  width: 100%;
  justify-content: flex-start;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid transparent;
  border-radius: var(--radius);
  font-size: 14px;
  font-weight: 300;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
}

.result-btn.is-active {
  background: var(--surface-active);
}

@media (prefers-reduced-motion: reduce) {
  .results-list {
    transition: none;
  }
}
</style>
