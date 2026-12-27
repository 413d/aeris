import type { SkyKind } from "./codes.ts"

export type Locale = "en" | "ru"

export const DEFAULT_LOCALE: Locale = "en"

export type PartKey = "morning" | "day" | "evening" | "night"

export type PrecipPhenomenon = "drizzle" | "rain" | "snow" | "thunder"

export interface Messages {
  sky: Record<SkyKind, string>
  parts: Record<PartKey, string>
  date: {
    days: readonly string[]
    months: readonly string[]
    format: (weekday: string, day: number, month: string) => string
  }
  delta: {
    sameAria: string
    warmerAria: (degrees: number) => string
    colderAria: (degrees: number) => string
  }
  verdict: {
    sameHeadline: string
    sameAria: string
    warmerHeadline: (degrees: number) => string
    colderHeadline: (degrees: number) => string
    subline: string
    warmerAria: (degrees: number) => string
    colderAria: (degrees: number) => string
  }
  conditions: {
    noPrecipitation: string
    phenomena: Record<PrecipPhenomenon, { will: string; maybe: string }>
    almostNoWind: string
    windUpTo: (ms: number) => string
  }
  ui: {
    localeLabel: string
    localeOptions: Record<Locale, string>
    timeLocale: string
    swUpdateAvailable: string
    swUpdating: string
    swUpdate: string
    storageWarning: string
    changeCityAria: (label: string) => string
    refreshForecastAria: string
    cityLabelSr: string
    cityPlaceholder: string
    cancel: string
    searching: string
    nothingFound: string
    searchError: string
    retry: string
    searchResultsAria: string
    weatherInAria: (cityName: string) => string
    loadingForecast: string
    offlineError: string
    networkError: string
    todayOverline: string
    updatingWithTime: (time: string) => string
    updating: string
    offlineWithTime: (time: string) => string
    offline: string
    refreshErrorWithTime: (time: string) => string
    refreshError: string
    updatedAt: (time: string) => string
    partsCaption: string
    noData: string
    hourlyAria: string
    nowSuffix: string
    precipChanceAria: (probability: string) => string
    weekAria: string
    dataAttribution: string
  }
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    sky: {
      clear: "clear",
      partly: "partly cloudy",
      cloudy: "cloudy",
      overcast: "overcast",
      fog: "fog",
      drizzle: "drizzle",
      rain: "rain",
      snow: "snow",
      thunder: "thunderstorm",
    },
    parts: {
      morning: "morning",
      day: "day",
      evening: "evening",
      night: "night",
    },
    date: {
      days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      format: (weekday, day, month) => `${weekday} ${day} ${month}`,
    },
    delta: {
      sameAria: "same as yesterday",
      warmerAria: (degrees) => `${degrees}° warmer than yesterday`,
      colderAria: (degrees) => `${degrees}° colder than yesterday`,
    },
    verdict: {
      sameHeadline: "ABOUT THE SAME AS YESTERDAY.",
      sameAria: "About the same as yesterday.",
      warmerHeadline: (degrees) => `${degrees}° WARMER,`,
      colderHeadline: (degrees) => `${degrees}° COLDER,`,
      subline: "than yesterday.",
      warmerAria: (degrees) => `${degrees}° warmer than yesterday.`,
      colderAria: (degrees) => `${degrees}° colder than yesterday.`,
    },
    conditions: {
      noPrecipitation: "No precipitation",
      phenomena: {
        thunder: { will: "Thunderstorm expected", maybe: "Possible thunderstorm" },
        snow: { will: "Snow expected", maybe: "Possible snow" },
        rain: { will: "Rain expected", maybe: "Possible rain" },
        drizzle: { will: "Drizzle expected", maybe: "Possible drizzle" },
      },
      almostNoWind: "almost no wind",
      windUpTo: (ms) => `wind up to ${ms} m/s`,
    },
    ui: {
      localeLabel: "Language",
      localeOptions: { en: "EN", ru: "RU" },
      timeLocale: "en-GB",
      swUpdateAvailable: "Update available",
      swUpdating: "Updating…",
      swUpdate: "Update",
      storageWarning: "Could not save data in your browser — settings apply only in this tab.",
      changeCityAria: (label) => `Change city: ${label}`,
      refreshForecastAria: "Refresh forecast",
      cityLabelSr: "Your city",
      cityPlaceholder: "e.g., London",
      cancel: "Cancel",
      searching: "Searching…",
      nothingFound: "Nothing found.",
      searchError: "Could not search.",
      retry: "Retry",
      searchResultsAria: "Search results",
      weatherInAria: (cityName) => `Weather in ${cityName}`,
      loadingForecast: "Loading forecast…",
      offlineError: "You're offline. Could not load weather.",
      networkError: "Could not load weather.",
      todayOverline: "Today's weather:",
      updatingWithTime: (time) => `Updating · as of ${time}`,
      updating: "Updating…",
      offlineWithTime: (time) => `Offline · as of ${time}`,
      offline: "Offline",
      refreshErrorWithTime: (time) => `Could not update · as of ${time}`,
      refreshError: "Could not update",
      updatedAt: (time) => `Updated at ${time}`,
      partsCaption: "Weather by time of day",
      noData: "no data",
      hourlyAria: "Hourly forecast",
      nowSuffix: " (now)",
      precipChanceAria: (probability) => `precipitation chance ${probability}`,
      weekAria: "7-day forecast",
      dataAttribution: "Data: Open-Meteo",
    },
  },
  ru: {
    sky: {
      clear: "ясно",
      partly: "малооблачно",
      cloudy: "облачно",
      overcast: "пасмурно",
      fog: "туман",
      drizzle: "морось",
      rain: "дождь",
      snow: "снег",
      thunder: "гроза",
    },
    parts: {
      morning: "утро",
      day: "день",
      evening: "вечер",
      night: "ночь",
    },
    date: {
      days: ["вс", "пн", "вт", "ср", "чт", "пт", "сб"],
      months: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
      format: (weekday, day, month) => `${weekday} ${day} ${month}`,
    },
    delta: {
      sameAria: "как вчера",
      warmerAria: (degrees) => `на ${degrees}° теплее, чем вчера`,
      colderAria: (degrees) => `на ${degrees}° холоднее, чем вчера`,
    },
    verdict: {
      sameHeadline: "ПРИМЕРНО КАК ВЧЕРА.",
      sameAria: "Примерно как вчера.",
      warmerHeadline: (degrees) => `НА ${degrees}° ТЕПЛЕЕ,`,
      colderHeadline: (degrees) => `НА ${degrees}° ХОЛОДНЕЕ,`,
      subline: "чем вчера.",
      warmerAria: (degrees) => `На ${degrees}° теплее, чем вчера.`,
      colderAria: (degrees) => `На ${degrees}° холоднее, чем вчера.`,
    },
    conditions: {
      noPrecipitation: "Без осадков",
      phenomena: {
        thunder: { will: "Будет гроза", maybe: "Возможна гроза" },
        snow: { will: "Будет снег", maybe: "Возможен снег" },
        rain: { will: "Будет дождь", maybe: "Возможен дождь" },
        drizzle: { will: "Будет морось", maybe: "Возможна морось" },
      },
      almostNoWind: "почти без ветра",
      windUpTo: (ms) => `ветер до ${ms} м/с`,
    },
    ui: {
      localeLabel: "Язык",
      localeOptions: { en: "EN", ru: "RU" },
      timeLocale: "ru-RU",
      swUpdateAvailable: "Доступна новая версия",
      swUpdating: "Обновляю…",
      swUpdate: "Обновить",
      storageWarning: "Не удалось сохранить данные в браузере — выбор действует только в этой вкладке.",
      changeCityAria: (label) => `Сменить город: ${label}`,
      refreshForecastAria: "Обновить прогноз",
      cityLabelSr: "Ваш город",
      cityPlaceholder: "Например, Санкт-Петербург",
      cancel: "Отмена",
      searching: "Ищу…",
      nothingFound: "Ничего не найдено.",
      searchError: "Не удалось выполнить поиск.",
      retry: "Повторить",
      searchResultsAria: "Результаты поиска",
      weatherInAria: (cityName) => `Погода в ${cityName}`,
      loadingForecast: "Загружаю прогноз…",
      offlineError: "Нет сети. Не удалось загрузить погоду.",
      networkError: "Не удалось загрузить погоду.",
      todayOverline: "Погода сегодня:",
      updatingWithTime: (time) => `Обновляю · данные на ${time}`,
      updating: "Обновляю…",
      offlineWithTime: (time) => `Нет сети · данные на ${time}`,
      offline: "Нет сети",
      refreshErrorWithTime: (time) => `Не удалось обновить · данные на ${time}`,
      refreshError: "Не удалось обновить",
      updatedAt: (time) => `Обновлено в ${time}`,
      partsCaption: "Погода по частям суток",
      noData: "нет данных",
      hourlyAria: "Почасовой прогноз",
      nowSuffix: " (сейчас)",
      precipChanceAria: (probability) => `вероятность осадков ${probability}`,
      weekAria: "Прогноз на неделю",
      dataAttribution: "Данные: Open-Meteo",
    },
  },
}

function primarySubtag(tag: string): string {
  return tag.trim().toLowerCase().split(/[-_]/)[0] ?? ""
}

export function normalizeLocale(value: unknown): Locale | null {
  if (typeof value !== "string") return null
  const primary = primarySubtag(value)
  if (primary === "en") return "en"
  if (primary === "ru") return "ru"
  return null
}

export function resolveLocale(
  saved: unknown,
  languages?: readonly string[] | null,
  fallbackLanguage?: string,
): Locale {
  const explicit = normalizeLocale(saved)
  if (explicit) return explicit

  const primary = languages?.find((lang) => lang.trim().length > 0) ?? fallbackLanguage ?? ""
  return primarySubtag(primary) === "ru" ? "ru" : DEFAULT_LOCALE
}
