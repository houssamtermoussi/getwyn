import en from './i18n/en.json'
import fr from './i18n/fr.json'

const translations = { en, fr }

const listeners = new Set()

function readLocale() {
  const saved = localStorage.getItem('getwyn-lang')
  return saved === 'en' || saved === 'fr' ? saved : 'fr'
}

export const i18n = {
  locale: readLocale(),
}

export function t(key) {
  const keys = key.split('.')
  let value = translations[i18n.locale]

  for (const part of keys) {
    if (value != null && Object.prototype.hasOwnProperty.call(value, part)) {
      value = value[part]
    } else {
      return key
    }
  }

  return value
}

export function onLocaleChange(listener) {
  listeners.add(listener)
}

export function setLocale(locale) {
  if (locale !== 'en' && locale !== 'fr') return
  i18n.locale = locale
  localStorage.setItem('getwyn-lang', locale)
  document.documentElement.lang = locale
  listeners.forEach((listener) => listener(locale))
}

document.documentElement.lang = i18n.locale
