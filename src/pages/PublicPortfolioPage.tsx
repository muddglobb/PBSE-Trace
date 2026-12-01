import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Code2, ExternalLink, Loader2, ShieldCheck } from 'lucide-react'
import {
  AttestationStatusBadge,
  EvidenceCountBadge,
} from '@/components/ui/StatusBadge'
import { EvidenceCard } from '@/components/ui/EvidenceCard'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import {
  fetchPublicPortfolio,
  type ResolvedPublicPortfolio,
} from '@/services/portfolioService'
import { portfolioToJsonLd } from '@/lib/jsonld'
import { describeSolidError } from '@/lib/solid'
import { formatDate, formatDateRange } from '@/lib/utils'

/**
 * Unauthenticated Public Portfolio Reader (/view?uri=<encodedPodPortfolioUri>)
 *
 * Reads a public schema:Collection directly from the contributor's Solid Pod
 * without any central backend server.
 */
export default function PublicPortfolioPage() {
  const [searchParams] = useSearchParams()
  const uri = searchParams.get('uri') || ''

  const [data, setData] = useState<ResolvedPublicPortfolio | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showJsonLd, setShowJsonLd] = useState(false)

  useEffect(() => {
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

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-surface border-b border-border px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <Link to="/" className="font-manrope font-extrabold text-xl text-ink tracking-tight">
            TR<span className="text-primary">ACE</span>
          </Link>
          <div className="flex items-center gap-3">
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
            <Link to="/dashboard" className="text-xs font-semibold text-primary hover:underline">
              Buat Portofolio Kamu →
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {loading ? (
          <div className="card p-16 text-center text-sm text-muted flex flex-col items-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
            <span>Membaca portofolio langsung dari Solid Pod…</span>
          </div>
        ) : error || !data ? (
          <div className="card p-12 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-coral mx-auto" />
            <h1 className="font-manrope font-bold text-xl text-ink">
              Portofolio Tidak Dapat Diakses
            </h1>
            <p className="text-sm text-muted max-w-md mx-auto">{error}</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Portfolio Header */}
            <section className="card p-7 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-lavender text-primary px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                Dibaca langsung dari Solid Pod (Read-Only)
              </div>
              <h1 className="font-manrope font-extrabold text-3xl text-ink">
                {data.portfolio.title}
              </h1>
              <p className="text-sm text-ink-soft leading-relaxed">{data.portfolio.description}</p>
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>
                  Kontributor: <strong className="text-ink">{data.ownerName}</strong>
                </span>
                <a
                  href={data.portfolio.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-primary hover:underline inline-flex items-center gap-1 break-all"
                >
                  Sumber Pod (.ttl)
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </section>

            {/* Contribution Items */}
            <section className="space-y-5">
              {data.items.length === 0 ? (
                <div className="card p-10 text-center text-sm text-muted">
                  Tidak ada kontribusi publik yang dapat dibaca pada portofolio ini.
                </div>
              ) : (
                data.items.map(({ contribution, project, evidences, attestations }) => {
                  const primaryAtt = attestations[0]
                  return (
                    <article key={contribution.uri} className="card p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="font-manrope font-bold text-xl text-ink">
                            {contribution.title}
                          </h2>
                          {project && (
                            <p className="text-xs font-semibold text-primary mt-0.5">
                              {project.title} • Peran: {project.role}
                              {project.organizationName ? ` (${project.organizationName})` : ''}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted">
                          {formatDateRange(contribution.startedAt, contribution.endedAt)}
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
                          <span className="block text-xs font-semibold text-muted mb-0.5">
                            Output / Hasil
                          </span>
                          <span className="text-ink">{contribution.outputSummary}</span>
                        </div>
                      )}

                      {evidences.length > 0 && (
                        <div className="space-y-2 pt-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                            Bukti Pendukung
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
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                            Konfirmasi Rekan (Peer Attestation dari Pod Kolaborator)
                          </h3>
                          {attestations.map((att) => (
                            <div
                              key={att.uri}
                              className="rounded-xl bg-surface-subtle/60 border border-border p-3.5 space-y-1"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <AttestationStatusBadge response={att.response} />
                                <span className="text-xs text-muted">{formatDate(att.createdAt)}</span>
                              </div>
                              <p className="text-xs text-ink">
                                Oleh <strong>{att.attesterName || att.attesterWebId}</strong>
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
