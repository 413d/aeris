<script setup lang="ts">
import { computed } from "vue"
import { skyLabel, type SkyKind } from "../weather/codes"
import type { Locale } from "../weather/i18n"

const props = defineProps<{
  kind: SkyKind | null
  locale?: Locale
  decorative?: boolean
}>()

interface IconSpec {
  circle?: { cx: number; cy: number; r: number }
  paths: readonly { d: string; strokeWidth?: number }[]
}

const CLOUD_SHAPE = "a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"
const cloud = (y: number) => `M17 ${y}${CLOUD_SHAPE}`

const ICONS: Record<SkyKind, IconSpec> = {
  clear: {
    circle: { cx: 12, cy: 12, r: 4 },
    paths: [
      {
        d: "M12 3v1M12 20v1M4.22 4.22l.71.71M19.07 19.07l.71.71M3 12h1M20 12h1M4.22 19.07l.71-.71M19.07 4.22l.71-.71",
      },
    ],
  },
  partly: {
    paths: [
      { d: cloud(19) },
      { d: "M8.5 7a4 4 0 0 1 6.5 3M12 3v1M18.5 5.5l-1 1M21 10h-1" },
    ],
  },
  cloudy: {
    paths: [{ d: cloud(19) }],
  },
  overcast: {
    paths: [{ d: cloud(14) }, { d: cloud(21) }],
  },
  fog: {
    paths: [{ d: "M5 11h14M4 15h16M7 19h10M9 7h6" }],
  },
  drizzle: {
    paths: [{ d: cloud(16) }, { d: "M8 18v3M12 18v3M16 18v3" }],
  },
  rain: {
    paths: [{ d: cloud(16) }, { d: "M8 18v3M12 18v3M16 18v3" }],
  },
  snow: {
    paths: [
      { d: cloud(16) },
      { d: "M8 19v.01M12 19v.01M16 19v.01", strokeWidth: 2 },
      { d: "M8 22v.01M12 22v.01M16 22v.01", strokeWidth: 2 },
    ],
  },
  thunder: {
    paths: [{ d: cloud(16) }, { d: "M11 16l-3 4h4l-2 4" }],
  },
}

const spec = computed(() => (props.kind ? ICONS[props.kind] : null))
</script>

<template>
  <span v-if="kind && spec" class="weather-icon-wrap">
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class="weather-icon"
    >
      <circle
        v-if="spec.circle"
        :cx="spec.circle.cx"
        :cy="spec.circle.cy"
        :r="spec.circle.r"
      />
      <path
        v-for="(p, i) in spec.paths"
        :key="i"
        :d="p.d"
        :stroke-width="p.strokeWidth"
      />
    </svg>
    <span v-if="!decorative" class="sr-only">{{ skyLabel(kind, locale) }}</span>
  </span>
</template>

<style scoped>
.weather-icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.weather-icon {
  display: block;
  flex-shrink: 0;
}
</style>
