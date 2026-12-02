import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'

export function ThemeToggle() {
  const { t } = useLanguage()
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  const Icon = dark ? Sun : Moon

  function toggleTheme() {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setDark(!dark)
    try {
      localStorage.setItem('trace:theme', next)
    } catch {
      // Apply the theme for this visit even when browser storage is unavailable.
    }
  }

  return (
    <button
      type="button"
      className="icon-button"
      aria-label={dark ? t('Aktifkan mode terang', 'Use light mode') : t('Aktifkan mode gelap', 'Use dark mode')}
      onClick={toggleTheme}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  )
}
