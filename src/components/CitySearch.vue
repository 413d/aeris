<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { searchCities } from '../weather/api'
import { cityLabel } from '../weather/storage'
import type { City } from '../weather/types'

const props = defineProps<{
  autofocus?: boolean
}>()

const emit = defineEmits<{
  (e: 'select', city: City): void
  (e: 'close'): void
}>()

const query = ref('')
const state = ref<'idle' | 'loading' | 'empty' | 'error' | 'results'>('idle')
const results = ref<City[]>([])

let timeout: ReturnType<typeof setTimeout>
let controller: AbortController | null = null
const inputRef = ref<HTMLInputElement | null>(null)
const rootRef = ref<HTMLElement | null>(null)

function onClickOutside(e: MouseEvent) {
  if (!rootRef.value) return
  const target = e.target as HTMLElement
  if (rootRef.value.contains(target)) return
  if (target.closest('.city-pill')) return
  emit('close')
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  if (props.autofocus) {
    inputRef.value?.focus()
  }
  document.addEventListener('click', onClickOutside)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  clearTimeout(timeout)
  controller?.abort()
  document.removeEventListener('click', onClickOutside)
  document.removeEventListener('keydown', onKeydown)
})

function onInput() {
  const text = query.value.trim()
  if (text.length < 2) {
    clearTimeout(timeout)
    controller?.abort()
    controller = null
    state.value = 'idle'
    results.value = []
    return
  }

  clearTimeout(timeout)
  timeout = setTimeout(() => {
    performSearch(text)
  }, 300)
}

async function performSearch(text: string) {
  clearTimeout(timeout)
  controller?.abort()
  controller = new AbortController()
  state.value = 'loading'
  
  try {
    const list = await searchCities(text, controller.signal)
    results.value = list
    state.value = list.length > 0 ? 'results' : 'empty'
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return
    state.value = 'error'
  }
}

function retry() {
  performSearch(query.value.trim())
}
</script>

<template>
  <div class="city-search" ref="rootRef">
    <div class="input-wrap">
      <label for="city-input" class="sr-only">Ваш город</label>
      <input
        id="city-input"
        ref="inputRef"
        v-model="query"
        @input="onInput"
        type="text"
        placeholder="Например, Санкт-Петербург"
        class="city-input"
      />
    </div>

    <div v-if="state === 'empty'" class="muted message">Ничего не найдено.</div>
    <div v-else-if="state === 'error'" class="message">
      <p class="muted">Не удалось выполнить поиск.</p>
      <button class="retry-btn" @click="retry">Повторить</button>
    </div>
    <ul v-else-if="state === 'results'" class="results-list">
      <li v-for="(c, index) in results" :key="index">
        <button class="result-btn" @click="emit('select', c)">
          {{ cityLabel(c) }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.city-search {
  margin-bottom: 48px;
}
.input-wrap {
  margin-bottom: 16px;
}
.city-input {
  background: var(--pill);
  color: inherit;
  border: none;
  border-radius: 22px;
  min-height: 44px;
  padding: 0 16px;
  font-size: 17px;
  width: 100%;
  box-sizing: border-box;
  font-family: inherit;
}
.city-input:focus {
  outline: none;
}
.message {
  font-size: 17px;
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
  font-family: inherit;
}
.results-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.result-btn {
  background: var(--pill);
  color: inherit;
  border: none;
  border-radius: 8px;
  min-height: 44px;
  padding: 8px 16px;
  font-size: 17px;
  width: 100%;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
}
</style>
