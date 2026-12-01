import { useState } from 'react'
import { Check, Code2, Copy, ExternalLink, X } from 'lucide-react'

interface JsonLdPreviewModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  resourceUri: string
  jsonLd: unknown
}

/**
 * Inspects the exact https://schema.org/ JSON-LD representation and Solid Pod URI
 * of any TRACE entity — ideal for transparency, data portability, and PBSE demo.
 */
export function JsonLdPreviewModal({
  isOpen,
  onClose,
  title,
  resourceUri,
  jsonLd,
}: JsonLdPreviewModalProps) {
  const [copied, setCopied] = useState(false)

  if (!isOpen) return null

  const formatted = JSON.stringify(jsonLd, null, 2)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formatted)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jsonld-modal-title"
    >
      <div className="bg-surface rounded-2xl border border-border shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Code2 className="w-5 h-5 text-primary shrink-0" />
            <h2 id="jsonld-modal-title" className="font-manrope font-bold text-base text-ink truncate">
              Schema.org JSON-LD — {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-muted hover:bg-surface-subtle hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 bg-surface-subtle border-b border-border text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-semibold text-muted">Solid Pod Resource URI: </span>
            <a
              href={resourceUri}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-primary hover:underline break-all inline-flex items-center gap-1"
            >
              {resourceUri}
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
          <a
            href="https://validator.schema.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal font-semibold hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Uji di validator.schema.org
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="p-5 overflow-auto flex-1 bg-[#1D1E2E] text-[#E8EAFF] text-xs font-mono leading-relaxed">
          <pre>{formatted}</pre>
        </div>

        <div className="px-5 py-3.5 border-t border-border flex items-center justify-between gap-3 bg-surface">
          <p className="text-xs text-muted">
            Disimpan sebagai RDF Turtle (<code className="text-ink">text/turtle</code>) di Pod dengan vocabulary 100% <code className="text-ink">https://schema.org/</code>.
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-secondary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-teal" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Tersalin' : 'Salin JSON-LD'}
          </button>
        </div>
      </div>
    </div>
  )
}
