import { useLanguage } from '@/contexts/LanguageContext'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, Code2, Copy, ExternalLink, X } from 'lucide-react'
import { isSafeHttpUrl } from '@/lib/utils'

interface JsonLdPreviewModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  resourceUri: string
  jsonLd: unknown
}

export function JsonLdPreviewModal({ isOpen, onClose, title, resourceUri, jsonLd }: JsonLdPreviewModalProps) {
  return isOpen ? <JsonLdDialog title={title} resourceUri={resourceUri} jsonLd={jsonLd} onClose={onClose} /> : null
}

function JsonLdDialog({ onClose, title, resourceUri, jsonLd }: Omit<JsonLdPreviewModalProps, 'isOpen'>) {
  const { t } = useLanguage()
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const formatted = JSON.stringify(jsonLd, null, 2) ?? 'null'

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const trigger = document.activeElement
    if (!dialog) return
    dialog.showModal()
    closeRef.current?.focus()

    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="trace-native-dialog w-[calc(100%-2rem)] max-w-3xl rounded-lg border border-border bg-surface text-ink"
    >
      <div className="flex max-h-[calc(100dvh-2rem)] min-w-0 flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary sm:flex">
              <Code2 className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id={titleId} className="break-words text-lg font-bold">Schema.org JSON-LD</h2>
              <p id={descriptionId} className="break-words text-sm text-muted">{title}</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t("Tutup", "Close")}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-ink"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col gap-2 overflow-y-auto border-b border-border bg-surface-subtle px-4 py-3 sm:px-6">
          <p className="text-xs font-semibold text-muted">{t("Sumber Solid Pod", "Solid Pod source")}</p>
          {isSafeHttpUrl(resourceUri) ? (
            <a href={resourceUri} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-xs text-primary underline">
              {resourceUri}
            </a>
          ) : (
            <span className="break-all font-mono text-xs text-ink-soft">{resourceUri}</span>
          )}
        </div>

        <pre
          tabIndex={0}
          aria-label={t("Isi JSON-LD", "JSON-LD contents")}
          className="trace-code min-h-24 min-w-0 flex-1 overflow-auto px-4 py-4 font-mono text-xs leading-relaxed sm:px-6"
        >
          {formatted}
        </pre>

        <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-4 py-3 sm:px-6">
          <a href="https://validator.schema.org/" target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-primary underline">{t("Buka validator Schema.org ", "Open Schema.org validator ")}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <button type="button" onClick={() => void handleCopy()}
            className="btn-secondary inline-flex min-h-11 items-center gap-2 px-4 text-sm">
            {copyStatus === 'copied' ? <Check className="size-4 text-teal" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copyStatus === 'copied' ? t("Tersalin", "Copied") : t("Salin JSON-LD", "Copy JSON-LD")}
          </button>
          <p role="status" className={copyStatus === 'failed' ? 'w-full text-sm text-muted' : 'sr-only'}>
            {copyStatus === 'failed' ? t("Papan klip tidak tersedia. Pilih dan salin teks JSON-LD secara manual.", "Clipboard unavailable. Select and copy the JSON-LD manually.") : copyStatus === 'copied' ? t("JSON-LD disalin.", "JSON-LD copied.") : ''}
          </p>
        </footer>
      </div>
    </dialog>
  )
}
