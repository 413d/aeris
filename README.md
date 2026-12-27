# aeris

A minimalist, offline-first weather PWA that answers one question first: **how does today compare to yesterday?**

[![Deploy to GitHub Pages](https://github.com/413d/aeris/actions/workflows/pages.yml/badge.svg)](https://github.com/413d/aeris/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Live demo:** [https://413d.github.io/aeris/](https://413d.github.io/aeris/)

## Features

- **Today vs. yesterday verdict** — current temperature and comparison (`+24°`, `4° warmer than yesterday`) plus plain-language precipitation and wind summary.
- **Time-of-day breakdown** — morning, day, evening, and upcoming night averages with deltas against the previous day.
- **Hourly & 7-day forecast** — remaining hours today (highlighting the current hour) and a 7-day outlook.
- **Bilingual UI (English & Russian)** — defaults to English, auto-detects Russian from the browser's primary language on first visit, and switches anytime via the header dropdown (`EN` / `RU`).
- **Zero API keys** — uses the public [Open-Meteo](https://open-meteo.com/) Forecast and Geocoding APIs directly from the browser.
- **Offline-first PWA** — caches the app shell via a build-stamped service worker and keeps the last forecast in `localStorage` for stale-while-revalidate startup.
- **Minimal footprint** — Vue 3 + TypeScript + Vite with no extra runtime dependencies and native `node --test` unit tests.

## Prerequisites

- [Node.js](https://nodejs.org/) `>= 24` (the test suite relies on Node's native TypeScript execution; CI runs Node `26`).
- `npm` (bundled with Node.js).

## Getting Started

```bash
git clone https://github.com/413d/aeris.git
cd aeris
npm install
npm run dev
```

Open the local Vite URL printed in your terminal. Search for a city to store it in `localStorage` and load the forecast.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm test` | Run unit tests via `node --test "src/**/*.test.ts"` |
| `npm run typecheck` | Run TypeScript checks across app, node, and test configs (`vue-tsc -b`) |
| `npm run build` | Type-check and build the production bundle into `dist/` (with stamped `dist/sw.js`) |
| `npm run preview` | Preview the production build locally |
| `npm run icons` | Regenerate PNG PWA icons in `public/icons/` |

## Architecture

- `src/weather/` — framework-free TypeScript modules for Open-Meteo API calls and timeouts (`api.ts`), payload validation (`types.ts`), WMO code mapping (`codes.ts`), EN/RU dictionaries and locale resolution (`i18n.ts`), timezone handling (`time.ts`), formatting (`format.ts`), verdict/conditions generation (`headline.ts`), day-part averages (`parts.ts`), `localStorage` persistence (`storage.ts`), and view assembly (`today.ts`).
- `src/composables/` — Vue composables for locale management (`useLocale.ts`), stale-while-revalidate forecast fetching (`useForecast.ts`), and debounced abort-safe city search (`useCitySearch.ts`).
- `src/components/` & `src/App.vue` — accessible dark-mode UI components (`CitySearch.vue`, `TodayScreen.vue`, `WeatherIcon.vue`).
- `public/sw.js` & `vite.config.ts` — offline service worker and build-time Vite plugin that hashes bundle outputs into `dist/sw.js` precache URLs.

## Deployment

Pushing to `main` triggers [`.github/workflows/pages.yml`](.github/workflows/pages.yml), which runs `npm ci`, `npm test`, and `npm run build` before publishing `dist/` to GitHub Pages. Pull requests against `main` run the verification job without deploying.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Acknowledgments

Weather and geocoding data provided by [Open-Meteo](https://open-meteo.com/).

Typography uses the self-hosted [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono) family under the SIL Open Font License (see `public/fonts/OFL.txt`).

## License

[MIT](LICENSE) © 2026 [413d](https://github.com/413d)
