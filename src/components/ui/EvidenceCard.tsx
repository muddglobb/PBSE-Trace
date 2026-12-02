import { useLanguage } from '@/contexts/LanguageContext'
import { translateMessage } from '@/lib/uiMessages'
import { useState } from 'react'
import { Download, ExternalLink, FileText, Link2, Loader2, Trash2 } from 'lucide-react'
import { extractHostname, formatDate, isSafeHttpUrl } from '@/lib/utils'
import { VisibilityBadge } from '@/components/ui/StatusBadge'
import { fetchEvidenceBlobUrl } from '@/services/evidenceService'
import type { Evidence } from '@/types'

interface EvidenceCardProps {
  evidence: Evidence
  customFetch?: typeof fetch
  onDelete?: (evidence: Evidence) => void
  onTogglePublic?: (evidence: Evidence) => void
  readOnly?: boolean
}

export function EvidenceCard({
  evidence,
  customFetch,
  onDelete,
  onTogglePublic,
  readOnly = false,
}: EvidenceCardProps) {
  const { locale, language, t } = useLanguage()
  const [opening, setOpening] = useState(false)
  const [openError, setOpenError] = useState<string | null>(null)

  const handleOpenFile = async () => {
    if (!evidence.resourceUri) return
    setOpening(true)
    setOpenError(null)
    try {
      const blobUrl = await fetchEvidenceBlobUrl(evidence.resourceUri, customFetch)
      window.open(blobUrl, '_blank', 'noopener,noreferrer')
    } catch {
      setOpenError('Gagal mengunduh file bukti dari Solid Pod.')
    } finally {
      setOpening(false)
    }
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-info-surface text-teal flex items-center justify-center shrink-0">
            {evidence.kind === 'file' ? (
              <FileText className="w-5 h-5" />
            ) : (
              <Link2 className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <h4 className="font-semibold text-sm text-ink break-words">
              {evidence.name}
            </h4>
            <p className="text-xs text-muted mt-0.5">
              {evidence.kind === 'file'
                ? `${evidence.mediaType || t("Berkas di Solid Pod", "Solid Pod file")} · ${t("Diunggah", "Uploaded")} ${formatDate(evidence.uploadedAt, locale)}`
                : `${extractHostname(evidence.externalUrl || '')} · ${t("Ditautkan", "Linked")} ${formatDate(evidence.uploadedAt, locale)}`}
            </p>
          </div>
        </div>

        {!readOnly && <VisibilityBadge visibility={evidence.visibility} className="shrink-0" />}
      </div>

      {evidence.description && (
        <p className="text-sm text-ink-soft leading-relaxed">{evidence.description}</p>
      )}

      {openError && <p className="text-xs text-danger-ink">{translateMessage(openError, language)}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
        <div className="flex items-center gap-2">
          {evidence.kind === 'link' ? (
            evidence.externalUrl && isSafeHttpUrl(evidence.externalUrl) ? (
              <a
                href={evidence.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >{t("Buka di ", "Open on ")}{extractHostname(evidence.externalUrl)}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <span className="text-xs text-muted">
                {t("Tautan eksternal tidak valid", "Invalid external link")}
              </span>
            )
          ) : (
            <button
              type="button"
              onClick={handleOpenFile}
              disabled={opening}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-60"
            >
              {opening ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {opening ? t("Memuat dari Pod…", "Loading from Pod…") : t("Buka atau unduh berkas", "Open or download file")}
            </button>
          )}
        </div>

        {!readOnly && (
          <div className="flex items-center gap-2">
            {onTogglePublic && (
              <button
                type="button"
                onClick={() => onTogglePublic(evidence)}
                className="min-h-11 text-xs font-medium text-muted hover:text-primary"
              >
                {evidence.visibility === 'public' ? t("Jadikan privat", "Make private") : t("Buka akses publik", "Allow public access")}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(evidence)}
                className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-muted hover:text-danger-ink"
              >
                <Trash2 className="w-3.5 h-3.5" />{t("Hapus", "Delete")}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
