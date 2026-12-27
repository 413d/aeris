import { readonly, ref, type Ref } from "vue"
import { resolveLocale, type Locale } from "../weather/i18n.ts"
import { loadLocale as defaultLoadLocale, saveLocale as defaultSaveLocale } from "../weather/storage.ts"

export interface UseLocaleDeps {
  loadLocale?: () => Locale | null
  saveLocale?: (locale: Locale) => boolean
  getNavigatorLanguages?: () => readonly string[] | undefined
  getNavigatorLanguage?: () => string | undefined
  setDocumentLang?: (locale: Locale) => void
}

export function useLocale(deps: UseLocaleDeps = {}): {
  locale: Readonly<Ref<Locale>>
  setLocale: (next: Locale) => boolean
} {
  const getSaved = deps.loadLocale ?? (() => defaultLoadLocale())
  const persist = deps.saveLocale ?? ((next: Locale) => defaultSaveLocale(next))
  const getLanguages =
    deps.getNavigatorLanguages ??
    (() => (typeof navigator !== "undefined" ? navigator.languages : undefined))
  const getLanguage =
    deps.getNavigatorLanguage ??
    (() => (typeof navigator !== "undefined" ? navigator.language : undefined))
  const applyLang =
    deps.setDocumentLang ??
    ((next: Locale) => {
      if (typeof document !== "undefined") {
        document.documentElement.lang = next
      }
    })

  const initial = resolveLocale(getSaved(), getLanguages(), getLanguage())
  const locale = ref<Locale>(initial)
  applyLang(initial)

  function setLocale(next: Locale): boolean {
    locale.value = next
    applyLang(next)
    return persist(next)
  }

  return {
    locale: readonly(locale),
    setLocale,
  }
}
