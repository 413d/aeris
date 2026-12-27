import type { SkyKind } from "./codes.ts"

export type Locale = "en" | "ru"

export const DEFAULT_LOCALE: Locale = "en"

export type PartKey = "morning" | "day" | "evening" | "night"

export type PrecipPhenomenon = "drizzle" | "rain" | "snow" | "thunder"

export interface Messages {
  sky: Record<SkyKind, string>
  parts: Record<PartKey, string>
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
    skipToContent: string
    localeLabel: string
    localeOptions: Record<Locale, string>
    timeLocale: string
    swUpdateAvailable: string
    swUpdating: string
    swUpdate: string
    storageWarning: string
    introTagline: string
    introHint: string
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
    updatingWithTime: (time: string) => string
    updating: string
    offlineWithTime: (time: string) => string
    offline: string
    refreshErrorWithTime: (time: string) => string
    refreshError: string
    updatedAt: (time: string) => string
    todayOverline: string
    partsHeading: string
    partsCaption: string
    partColumn: string
    tempColumn: string
    conditionsColumn: string
    deltaColumn: string
    noData: string
    hourlyAria: string
    nowLabel: string
    precipChanceAria: (probability: string) => string
    weekAria: string
    dataPrefix: string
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
      windUpTo: (ms) => `wind up to ${ms}\u00a0m/s`,
    },
    ui: {
      skipToContent: "Skip to content",
      localeLabel: "Language",
      localeOptions: { en: "EN", ru: "RU" },
      timeLocale: "en-GB",
      swUpdateAvailable: "Update available",
      swUpdating: "Updating…",
      swUpdate: "Update",
      storageWarning: "Couldn’t save data in this browser. Settings apply only in this tab.",
      introTagline: "Today, compared with yesterday.",
      introHint: "Search for a city to see the forecast and how it compares.",
      changeCityAria: (label) => `Change city: ${label}`,
      refreshForecastAria: "Refresh forecast",
      cityLabelSr: "Your city",
      cityPlaceholder: "Search city, e.g. London…",
      cancel: "Cancel",
      searching: "Searching…",
      nothingFound: "No cities matched. Try another spelling.",
      searchError: "Couldn’t search. Check your connection, then retry.",
      retry: "Retry",
      searchResultsAria: "Search results",
      weatherInAria: (cityName) => `Weather in ${cityName}`,
      loadingForecast: "Loading forecast…",
      offlineError: "You’re offline. Connect to the internet, then retry.",
      networkError: "Couldn’t load the weather. Check your connection, then retry.",
      updatingWithTime: (time) => `Updating · as of ${time}`,
      updating: "Updating…",
      offlineWithTime: (time) => `Offline · as of ${time}`,
      offline: "Offline",
      refreshErrorWithTime: (time) => `Couldn’t update · as of ${time}`,
      refreshError: "Couldn’t update",
      updatedAt: (time) => `Updated at ${time}`,
      todayOverline: "Today’s weather is:",
      partsHeading: "By Time of Day",
      partsCaption: "Weather by time of day",
      partColumn: "Time of day",
      tempColumn: "Temperature",
      conditionsColumn: "Conditions",
      deltaColumn: "vs. yesterday",
      noData: "no data",
      hourlyAria: "Hourly Forecast",
      nowLabel: "now",
      precipChanceAria: (probability) => `precipitation chance ${probability}`,
      weekAria: "7-Day Forecast",
      dataPrefix: "Data:",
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
      windUpTo: (ms) => `ветер до ${ms}\u00a0м/с`,
    },
    ui: {
      skipToContent: "Перейти к содержимому",
      localeLabel: "Язык",
      localeOptions: { en: "EN", ru: "RU" },
      timeLocale: "ru-RU",
      swUpdateAvailable: "Доступна новая версия",
      swUpdating: "Обновляю…",
      swUpdate: "Обновить",
      storageWarning: "Не удалось сохранить данные в браузере. Настройки действуют только в этой вкладке.",
      introTagline: "Сегодня, по сравнению со вчера.",
      introHint: "Найдите город, чтобы увидеть прогноз и разницу.",
      changeCityAria: (label) => `Сменить город: ${label}`,
      refreshForecastAria: "Обновить прогноз",
      cityLabelSr: "Ваш город",
      cityPlaceholder: "Город, например Лондон…",
      cancel: "Отмена",
      searching: "Ищу…",
      nothingFound: "Города не найдены. Попробуйте изменить запрос.",
      searchError: "Не удалось выполнить поиск. Проверьте подключение и повторите попытку.",
      retry: "Повторить",
      searchResultsAria: "Результаты поиска",
      weatherInAria: (cityName) => `Погода в ${cityName}`,
      loadingForecast: "Загружаю прогноз…",
      offlineError: "Нет сети. Подключитесь к интернету и повторите попытку.",
      networkError: "Не удалось загрузить погоду. Проверьте подключение и повторите попытку.",
      updatingWithTime: (time) => `Обновляю · данные на ${time}`,
      updating: "Обновляю…",
      offlineWithTime: (time) => `Нет сети · данные на ${time}`,
      offline: "Нет сети",
      refreshErrorWithTime: (time) => `Не удалось обновить · данные на ${time}`,
      refreshError: "Не удалось обновить",
      updatedAt: (time) => `Обновлено в ${time}`,
      todayOverline: "Погода сегодня:",
      partsHeading: "По частям суток",
      partsCaption: "Погода по частям суток",
      partColumn: "Часть суток",
      tempColumn: "Температура",
      conditionsColumn: "Погода",
      deltaColumn: "со вчера",
      noData: "нет данных",
      hourlyAria: "Почасовой прогноз",
      nowLabel: "сейчас",
      precipChanceAria: (probability) => `вероятность осадков ${probability}`,
      weekAria: "Прогноз на 7 дней",
      dataPrefix: "Данные:",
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
