// English and Vietnamese. The English sentence is the key, so a missing translation still reads well.
//   t('Sign in')                                  → "Đăng nhập"
//   t('{count} to fill in', { count: 2 })         → "Còn 2 mục"
//   fromServer(error.message)                     → API sentences, also those with names or times in them
//   dateFormat({ dateStyle: 'long' }).format(day) → follows the language, safe to keep at module level
// Call t() while rendering, never at module level: the text must change with the language.
import { useSyncExternalStore } from 'react'
import { patterns, vi } from '../locales/vi/index.js'

const KEY = 'clubflow.language'
const LOCALE = { en: 'en-GB', vi: 'vi-VN' }
const listeners = new Set()
let language = initial()

function initial() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved in LOCALE) return saved
  } catch {
    // Storage is blocked: fall back to the browser's language
  }
  return globalThis.navigator?.language?.toLowerCase().startsWith('vi') ? 'vi' : 'en'
}

export const currentLanguage = () => language

export function setLanguage(next) {
  language = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // The choice then lasts until the page is reloaded
  }
  document.documentElement.lang = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const useLanguage = () => useSyncExternalStore(subscribe, () => language)

const fill = (text, values) =>
  values ? text.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? values[name] : whole)) : text

export const t = (text, values) => fill((language === 'vi' && vi[text]) || text, values)

export function fromServer(text) {
  if (language !== 'vi' || !text) return text
  if (vi[text]) return vi[text]
  for (const [pattern, translate] of patterns) {
    const match = pattern.exec(text)
    if (match) return translate(...match.slice(1))
  }
  return text
}

export const formatNumber = (value) => value.toLocaleString(LOCALE[language])

export function dateFormat(options) {
  const cache = {}
  const current = () => (cache[language] ??= new Intl.DateTimeFormat(LOCALE[language], options))
  return {
    format: (value) => current().format(value),
    formatToParts: (value) => current().formatToParts(value),
  }
}
