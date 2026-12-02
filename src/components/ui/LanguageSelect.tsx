import { Languages } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'

export function LanguageSelect() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <label className="language-select">
      <Languages size={17} aria-hidden="true" />
      <span className="sr-only">{t('Bahasa antarmuka', 'Interface language')}</span>
      <select value={language} onChange={(event) => setLanguage(event.target.value === 'en' ? 'en' : 'id')}>
        <option value="id" lang="id">Bahasa Indonesia</option>
        <option value="en" lang="en">English</option>
      </select>
    </label>
  )
}
