import { useLanguage } from '@/contexts/LanguageContext'

export const RECORD_PAGE_SIZE = 12

export function RecordPagination({ page, total, onChange }: {
  page: number
  total: number
  onChange: (page: number) => void
}) {
  const { t, locale } = useLanguage()
  if (total <= RECORD_PAGE_SIZE) return null
  const start = page * RECORD_PAGE_SIZE + 1
  const end = Math.min(total, start + RECORD_PAGE_SIZE - 1)
  const number = new Intl.NumberFormat(locale)

  return (
    <nav aria-label={t('Navigasi hasil', 'Results pagination')} className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3">
      <p role="status" className="text-sm text-muted">
        {t(
          `${number.format(start)}–${number.format(end)} dari ${number.format(total)} catatan`,
          `${number.format(start)}–${number.format(end)} of ${number.format(total)} records`,
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)} className="btn-secondary text-sm">{t('Sebelumnya', 'Previous')}</button>
        <button type="button" disabled={end === total} onClick={() => onChange(page + 1)} className="btn-secondary text-sm">{t('Berikutnya', 'Next')}</button>
      </div>
    </nav>
  )
}
