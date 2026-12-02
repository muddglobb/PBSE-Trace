import { useLanguage } from '@/contexts/LanguageContext'

export function LoadingPanel({ label }: { label?: string }) {
  const { t } = useLanguage()

  return (
    <div className="loading-panel" role="status">
      <span className="sr-only">{label ?? t('Memuat halaman…', 'Loading page…')}</span>
      <div className="loading-line w-2/5" aria-hidden="true" />
      <div className="loading-line w-4/5" aria-hidden="true" />
      <div className="loading-line w-3/5" aria-hidden="true" />
    </div>
  )
}
