import { useLanguage } from '@/contexts/LanguageContext'
import { translateMessage } from '@/lib/uiMessages'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Code2, ExternalLink, Loader2, ShieldCheck } from 'lucide-react'
import {
  AttestationStatusBadge,
  EvidenceCountBadge,
} from '@/components/ui/StatusBadge'
import { LanguageSelect } from '@/components/ui/LanguageSelect'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { EvidenceCard } from '@/components/ui/EvidenceCard'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import {
  fetchPublicPortfolio,
  type ResolvedPublicPortfolio,
} from '@/services/portfolioService'
import { portfolioToJsonLd } from '@/lib/jsonld'
import { describeSolidError } from '@/lib/solid'
import { formatDate, formatDateRange, isSafeHttpUrl } from '@/lib/utils'

/**
 * Unauthenticated Public Portfolio Reader (/view?uri=<encodedPodPortfolioUri>)
 *
 * Reads a public schema:Collection directly from the contributor's Solid Pod
 * without any central backend server.
 */
export default function PublicPortfolioPage() {
  const { t, language, locale } = useLanguage()
  const [searchParams] = useSearchParams()
  const uri = searchParams.get('uri') || ''

  const [data, setData] = useState<ResolvedPublicPortfolio | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showJsonLd, setShowJsonLd] = useState(false)

  useEffect(() => {
    setData(null)
    setShowJsonLd(false)
    if (!uri) {
      setError('Parameter ?uri= tidak ditemukan pada tautan portofolio.')
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError(null)
    fetchPublicPortfolio(uri)
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) {
          setError(
            describeSolidError(
              err,
              'Portofolio tidak dapat diakses. Pemilik mungkin telah mencabut akses publik pada Solid Pod.'
            )
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [uri])

  useEffect(() => {
    if (!data || loading || error) return
    const title = document.title
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const description = meta?.content
    document.title = `${data.portfolio.title} · TRACE`
    if (meta && data.portfolio.description) meta.content = data.portfolio.description
    return () => {
      document.title = title
      if (meta && description !== undefined) meta.content = description
    }
  }, [data, error, language, loading])

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-surface border-b border-border px-6 py-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="trace-wordmark">
            TRACE
          </Link>
          <div className="trace-public-actions flex flex-wrap items-center gap-x-4 gap-y-1">
            <LanguageSelect />
            <ThemeToggle />
            {data && (
              <button
                type="button"
                onClick={() => setShowJsonLd(true)}
                className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
              >
                <Code2 className="w-3.5 h-3.5" />
                Schema.org JSON-LD
              </button>
            )}
            <Link to="/dashboard" className="inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:underline">{t("Buat portofolio Anda", "Create your portfolio")}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {loading ? (
          <div className="card p-16 text-center text-sm text-muted flex flex-col items-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
            <span>{t("Memuat portofolio dari Solid Pod…", "Loading portfolio from Solid Pod…")}</span>
          </div>
        ) : error || !data ? (
          <div className="card p-12 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-danger-ink mx-auto" />
            <h1 className="trace-title">{t("Portofolio tidak dapat diakses", "Portfolio unavailable")}
            </h1>
            <p className="text-sm text-muted max-w-md mx-auto">{translateMessage(error, language)}</p>
          </div>
        ) : (
          <div className="space-y-8">
            <section className="record-sheet space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-accent text-primary px-3 py-1 rounded">
                <ShieldCheck className="w-3.5 h-3.5" />{t("Portofolio baca-saja dari Solid Pod", "Read-only portfolio from Solid Pod")}
              </div>
              <h1 className="trace-title">
                {data.portfolio.title}
              </h1>
              <p className="text-sm text-ink-soft leading-relaxed">{data.portfolio.description}</p>
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>{t("Kontributor: ", "Contributor: ")}<strong className="text-ink">{data.ownerName}</strong>
                </span>
                {isSafeHttpUrl(data.portfolio.uri) && (
                  <a
                    href={data.portfolio.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-primary hover:underline inline-flex items-center gap-1 break-all"
                  >{t("Sumber Pod (.ttl) ", "Pod source (.ttl) ")}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </section>
            <section className="space-y-5">
              {data.items.length === 0 ? (
                <div className="card p-10 text-center text-sm text-muted">{t("Tidak ada kontribusi publik yang dapat dibaca pada portofolio ini.", "This portfolio has no publicly readable contributions.")}
                </div>
              ) : (
                data.items.map(({ contribution, project, evidences, attestations }) => {
                  const primaryAtt = attestations[0]
                  return (
                    <article key={contribution.uri} className="record-row space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="font-bold text-xl text-ink">
                            {contribution.title}
                          </h2>
                          {project && (
                            <p className="text-xs font-semibold text-primary mt-0.5">
                              {project.title} {t(" · Peran:", " · Role:")} {project.role}
                              {project.organizationName ? ` (${project.organizationName})` : ''}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted">
                          {formatDateRange(contribution.startedAt, contribution.endedAt, locale)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <EvidenceCountBadge count={evidences.length} />
                        <AttestationStatusBadge
                          response={primaryAtt ? primaryAtt.response : 'none'}
                          count={attestations.length}
                        />
                      </div>

                      <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line">
                        {contribution.description}
                      </p>

                      {contribution.outputSummary && (
                        <div className="rounded-xl bg-surface-subtle p-3.5 text-sm">
                          <span className="block text-xs font-semibold text-muted mb-0.5">{t("Hasil", "Outcome")}
                          </span>
                          <span className="text-ink">{contribution.outputSummary}</span>
                        </div>
                      )}

                      {evidences.length > 0 && (
                        <div className="space-y-2 pt-2">
                          <h3 className="text-xs font-semibold text-muted">{t("Bukti pendukung", "Supporting evidence")}
                          </h3>
                          <div className="grid grid-cols-1 gap-2.5">
                            {evidences.map((ev) => (
                              <EvidenceCard key={ev.uri} evidence={ev} readOnly />
                            ))}
                          </div>
                        </div>
                      )}

                      {attestations.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-border">
                          <h3 className="text-xs font-semibold text-muted">{t("Konfirmasi dari Pod rekan", "Peer reviews from reviewers’ Pods")}
                          </h3>
                          {attestations.map((att) => (
                            <div
                              key={att.uri}
                              className="rounded-xl bg-surface-subtle/60 border border-border p-3.5 space-y-1"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <AttestationStatusBadge response={att.response} />
                                <span className="text-xs text-muted">{formatDate(att.createdAt, locale)}</span>
                              </div>
                              <p className="text-xs text-ink">{t("Oleh ", "By ")}<strong>{att.attesterName || att.attesterWebId}</strong>
                              </p>
                              <p className="text-sm text-ink-soft">{att.scopeDescription}</p>
                              {att.comment && (
                                <p className="text-xs text-muted italic">&ldquo;{att.comment}&rdquo;</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  )
                })
              )}
            </section>
          </div>
        )}
      </main>

      {data && (
        <JsonLdPreviewModal
          isOpen={showJsonLd}
          onClose={() => setShowJsonLd(false)}
          title={data.portfolio.title}
          resourceUri={data.portfolio.uri}
          jsonLd={portfolioToJsonLd(
            data.portfolio,
            data.items.map((i) => i.contribution)
          )}
        />
      )}
    </div>
  )
}
