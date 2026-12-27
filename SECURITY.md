# Security Policy

## Scope

`aeris` is a static, client-side Progressive Web App with no backend servers, user accounts, or API keys. Weather and geocoding data are fetched directly from [Open-Meteo](https://open-meteo.com/) over HTTPS, and user preferences (selected city, cached forecast, and language) are stored locally in the browser's `localStorage`.

## Reporting a Vulnerability

If you discover a security vulnerability (for example, in the service worker caching logic, input handling, build workflow, or dependencies), please report it privately using GitHub Security Advisories:

- [Report a vulnerability](https://github.com/413d/aeris/security/advisories/new)

If private advisory reporting is unavailable, please open a minimal issue without sharing exploit details publicly and request a private contact channel.
