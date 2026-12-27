# Contributing to aeris

Thank you for your interest in contributing to `aeris`!

## Prerequisites

- **Node.js `>= 24`** (CI runs Node `26` and runs TypeScript tests natively via `node --test`).
- **npm**

## Local Setup

```bash
git clone https://github.com/413d/aeris.git
cd aeris
npm install
npm run dev
```

## Verification Checks

Before opening a pull request, make sure all checks pass:

```bash
npm test
npm run typecheck
npm run build
```

## Project Conventions

- **Keep dependencies minimal:** `vue` is the only runtime dependency. Avoid adding packages for logic that can stay small and self-contained.
- **TypeScript compatibility:** Modules under `src/weather/` and `src/composables/` run directly under Node (`tsconfig.test.json`), so keep them compatible with `erasableSyntaxOnly: true` and use explicit `.ts` extensions in relative imports between `.ts` files. Keep `.vue` imports extensionless (`tsconfig.app.json`).
- **Bilingual copy (EN / RU):** User-facing copy belongs in `src/weather/i18n.ts` with English as the default and fallback (`DEFAULT_LOCALE = "en"`).
- **Tests:** Add or update unit tests alongside changes in `src/weather/` and `src/composables/`.
- **Accessibility & PWA offline support:** Keep semantic landmarks, keyboard navigation, screen-reader labels, and `public/sw.js` offline behavior intact.

## Pull Requests

1. Fork the repository and create a branch from `main`.
2. Keep changes focused and small.
3. Run `npm test`, `npm run typecheck`, and `npm run build`.
4. Open a pull request describing what changed and why.
