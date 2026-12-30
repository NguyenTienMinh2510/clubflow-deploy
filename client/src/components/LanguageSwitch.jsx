import { setLanguage, useLanguage } from '../lib/i18n.js'

// The button names the language it switches to, in that language.
export default function LanguageSwitch() {
  const next = useLanguage() === 'vi' ? 'en' : 'vi'
  const label = next === 'vi' ? 'Tiếng Việt' : 'English'
  return (
    <button className="language-switch" type="button" lang={next} aria-label={label} onClick={() => setLanguage(next)}>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
      </svg>
      {next.toUpperCase()}
    </button>
  )
}
