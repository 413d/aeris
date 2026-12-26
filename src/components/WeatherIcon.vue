<template>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="weather-icon">
    <!-- clear -->
    <template v-if="kind === 'clear'">
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 3v1M12 20v1M4.22 4.22l.71.71M19.07 19.07l.71.71M3 12h1M20 12h1M4.22 19.07l.71-.71M19.07 4.22l.71-.71"/>
    </template>
    
    <!-- partly -->
    <template v-else-if="kind === 'partly'">
      <path d="M17 19a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"/>
      <path d="M8.5 7a4 4 0 0 1 6.5 3M12 3v1M18.5 5.5l-1 1M21 10h-1"/>
    </template>

    <!-- cloudy -->
    <template v-else-if="kind === 'cloudy'">
      <path d="M17 19a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"/>
    </template>

    <!-- overcast -->
    <template v-else-if="kind === 'overcast'">
      <path d="M17 14a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"/>
      <path d="M17 21a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"/>
    </template>

    <!-- fog -->
    <template v-else-if="kind === 'fog'">
      <path d="M5 11h14M4 15h16M7 19h10M9 7h6"/>
    </template>

    <!-- rain and drizzle -->
    <template v-else-if="kind === 'rain' || kind === 'drizzle'">
      <path d="M17 16a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"/>
      <path d="M8 18v3M12 18v3M16 18v3"/>
    </template>

    <!-- snow -->
    <template v-else-if="kind === 'snow'">
      <path d="M17 16a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"/>
      <path d="M8 19v.01M12 19v.01M16 19v.01" stroke-width="2"/>
      <path d="M8 22v.01M12 22v.01M16 22v.01" stroke-width="2"/>
    </template>

    <!-- thunder -->
    <template v-else-if="kind === 'thunder'">
      <path d="M17 16a4 4 0 0 0 0-8h-.5a5.5 5.5 0 0 0-10.5 2 4 4 0 0 0 0 6h11z"/>
      <path d="M11 16l-3 4h4l-2 4"/>
    </template>
  </svg>
</template>

<script setup lang="ts">
import type { SkyKind } from "../weather/codes"

defineProps<{
  kind: SkyKind
}>()
</script>

<style scoped>
.weather-icon {
  flex-shrink: 0;
}
</style>
