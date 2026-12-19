import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import ur from './locales/ur.json'

export type SupportedLanguage = 'en' | 'ur'

export const LANGUAGE_STORAGE_KEY = 'roziroti.language'

export function isSupportedLanguage(value: string | null): value is SupportedLanguage {
  return value === 'en' || value === 'ur'
}

export function getInitialLanguage(): SupportedLanguage {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (isSupportedLanguage(saved)) {
      return saved
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'en'
}

export function applyDocumentDirection(language: SupportedLanguage): void {
  if (typeof document === 'undefined') {
    return
  }
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr'
}

export function setAppLanguage(language: SupportedLanguage): Promise<unknown> {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Ignore storage write errors
  }
  applyDocumentDirection(language)
  return i18n.changeLanguage(language)
}

const initialLanguage = getInitialLanguage()
applyDocumentDirection(initialLanguage)

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ur: { translation: ur },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
