import { useLanguage } from '@/contexts/LanguageContext'
import { translateMessage } from '@/lib/uiMessages'

export function FieldMessage({ id, message }: { id: string; message?: string }) {
  const { language } = useLanguage()
  if (!message) return null
  return <p id={id} className="mt-1 text-sm text-danger-ink" role="alert">{translateMessage(message, language)}</p>
}
