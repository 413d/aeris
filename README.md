# aeris

Личная PWA погоды со сравнением сегодняшней погоды со вчера.

Адрес приложения: https://413d.github.io/aeris/
Новая версия публикуется автоматически при каждом push в `main`.

## Архитектура

- `src/weather/` — чистые модули работы с API Open-Meteo, разбором и валидацией ответов, часовыми поясами, форматированием и сборкой модели дня (`today.ts`).
- `src/composables/` — реактивная логика загрузки прогноза (`useForecast.ts`) и поиска города (`useCitySearch.ts`).
- `src/components/`, `src/App.vue` — интерфейс Vue 3.
- `public/sw.js` и плагин в `vite.config.ts` — офлайн-кэширование и штамповка списка ассетов в `dist/sw.js` при сборке.

## Команды

- `npm run dev` — локальный сервер разработки
- `npm test` — unit-тесты (`node --test`)
- `npm run typecheck` — проверка типов (`vue-tsc -b`)
- `npm run build` — проверка типов и production-сборка в `dist/`
- `npm run icons` — генерация PNG-иконок в `public/icons/`

Данные: [Open-Meteo](https://open-meteo.com/)
