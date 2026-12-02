import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { config } from 'zod'
import { en, id } from 'zod/locales'

type Language = 'id' | 'en'
const storageKey = 'trace:language'

interface LanguageState {
  language: Language
  locale: 'id-ID' | 'en-GB'
  setLanguage: (language: Language) => void
  t: (indonesian: string, english: string) => string
}

const LanguageContext = createContext<LanguageState | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem(storageKey) === 'en' ? 'en' : 'id'
    } catch {
      return 'id'
    }
  })

  useEffect(() => {
    document.documentElement.lang = language
    document.title = language === 'id' ? 'TRACE — Catatan kontribusi' : 'TRACE — Contribution records'
    config(language === 'id' ? id() : en())
    try {
      localStorage.setItem(storageKey, language)
    } catch {
      // The language still applies for this session if storage is unavailable.
    }
  }, [language])

  return (
    <LanguageContext.Provider value={{
      language,
      locale: language === 'id' ? 'id-ID' : 'en-GB',
      setLanguage,
      t: (indonesian, english) => language === 'id' ? indonesian : english,
    }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage requires LanguageProvider')
  return value
}
