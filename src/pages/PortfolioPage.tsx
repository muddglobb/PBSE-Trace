import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  Share2,
  Trash2,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import {
  AttestationStatusBadge,
  EvidenceCountBadge,
  VisibilityBadge,
} from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useProjects } from '@/hooks/useProjects'
import { useContributions } from '@/hooks/useContributions'
import {
  createAndPublishPortfolio,
  deletePortfolio,
  listPortfolios,
  republishPortfolioAccess,
  revokePortfolioAccess,
} from '@/services/portfolioService'
import { portfolioToJsonLd } from '@/lib/jsonld'
import { describeSolidError } from '@/lib/solid'
import { formatDate, formatDateRange } from '@/lib/utils'
import type { Portfolio } from '@/types'

export default function PortfolioPage() {
  const { session, podUrl, isLoggedIn, podReady, profileName, webId } = useSolidAuth()
  const { projects } = useProjects()
  const { contributions, loading: loadingContribs } = useContributions()

  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [loadingPortfolios, setLoadingPortfolios] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedUris, setSelectedUris] = useState<string[]>([])
  const [includeEvidence, setIncludeEvidence] = useState(true)
  const [publishing, setPublishing] = useState(false)

  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [inspectPortfolio, setInspectPortfolio] = useState<Portfolio | null>(null)

  const projectMap = new Map(projects.map((p) => [p.thingUri, p]))

  useEffect(() => {
    if (!isLoggedIn || !podUrl || !podReady) return
    setLoadingPortfolios(true)
    listPortfolios(session, podUrl)
      .then(setPortfolios)
      .catch((err) => setError(describeSolidError(err, 'Gagal memuat daftar portofolio.')))
      .finally(() => setLoadingPortfolios(false))
  }, [session, podUrl, isLoggedIn, podReady])

  const toggleSelect = (thingUri: string) => {
    setSelectedUris((prev) =>
      prev.includes(thingUri) ? prev.filter((u) => u !== thingUri) : [...prev, thingUri]
    )
  }

  const selectedContributions = contributions.filter((c) => selectedUris.includes(c.thingUri))

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault()
    if (!podUrl) return
    if (selectedContributions.length === 0) {
      setError('Pilih minimal satu kontribusi untuk dimasukkan ke portofolio.')
      return
    }
    setPublishing(true)
    setError(null)
    setSuccessMsg(null)
    try {
      const { portfolio } = await createAndPublishPortfolio(
        session,
        podUrl,
        {
          title,
          description,
          contributionUris: selectedContributions.map((c) => c.thingUri),
        },
        selectedContributions,
        includeEvidence
      )
      setPortfolios((prev) => [portfolio, ...prev])
      setTitle('')
      setDescription('')
      setSelectedUris([])
      setSuccessMsg(
        'Portofolio berhasil disimpan sebagai schema:Collection dan dibuka akses baca publiknya hanya untuk item terpilih.'
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mempublikasikan portofolio di Solid Pod.'))
    } finally {
      setPublishing(false)
    }
  }

  const shareUrlFor = (uri: string) =>
    `${window.location.origin}/view?uri=${encodeURIComponent(uri)}`

  const handleCopyShare = async (pf: Portfolio) => {
    await navigator.clipboard.writeText(shareUrlFor(pf.uri))
    setCopiedId(pf.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleToggleAccess = async (pf: Portfolio) => {
    setError(null)
    try {
      const updated =
        pf.visibility === 'public'
          ? await revokePortfolioAccess(session, pf)
          : await republishPortfolioAccess(session, pf)
      setPortfolios((prev) => prev.map((item) => (item.uri === updated.uri ? updated : item)))
      setSuccessMsg(
        updated.visibility === 'public'
          ? `Akses publik untuk "${updated.title}" diaktifkan kembali.`
          : `Akses publik untuk "${updated.title}" dicabut (HTTP 401/403 bagi penerima tautan baru).`
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mengubah akses publik portofolio.'))
    }
  }

  const handleDelete = async (pf: Portfolio) => {
    if (!window.confirm(`Hapus portofolio "${pf.title}" dari Solid Pod?`)) return
    try {
      await deletePortfolio(session, pf)
      setPortfolios((prev) => prev.filter((item) => item.uri !== pf.uri))
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menghapus portofolio.'))
    }
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">Portofolio</h1>
        <p className="text-muted text-sm mt-1">
          Pilih kontribusi tertentu untuk dijadikan halaman portofolio publik berbasis{' '}
          <code className="text-ink">schema:Collection</code> tanpa mengekspos isi Pod lainnya.
        </p>
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : (
        <div className="space-y-8">
          {error && <ErrorBanner message={error} />}
          {successMsg && (
            <div className="rounded-xl bg-[#DDF5EF] border border-teal/30 px-4 py-3 text-sm text-[#145E55]">
              {successMsg}
            </div>
          )}

          {/* Builder + Live Preview */}
          {loadingContribs ? (
            <div className="card p-10 text-center text-sm text-muted flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              Memuat kontribusi…
            </div>
          ) : contributions.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="w-12 h-12 text-border" />}
              title="Belum ada kontribusi untuk dikurasi"
              description="Catat kontribusimu terlebih dahulu agar dapat dipilih dan dibagikan sebagai portofolio."
              action={
                <Link to="/contributions?new=1" className="btn-primary text-sm">
                  Catat Kontribusi
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Selection & Publish Form */}
              <form onSubmit={handlePublish} className="card p-6 space-y-4">
                <h2 className="font-manrope font-bold text-lg text-ink">
                  Buat Portofolio Baru
                </h2>

                <div>
                  <label htmlFor="pf-title" className="block text-xs font-semibold text-ink mb-1">
                    Judul portofolio (wajib)
                  </label>
                  <input
                    id="pf-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Portofolio Lamaran Magang Software Engineering"
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="pf-desc" className="block text-xs font-semibold text-ink mb-1">
                    Pengantar singkat (wajib)
                  </label>
                  <textarea
                    id="pf-desc"
                    rows={2}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ringkasan pengalaman atau fokus kontribusi yang ingin kamu tunjukkan."
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-ink mb-2">
                    Pilih kontribusi yang akan ditampilkan ({selectedUris.length} dipilih)
                  </p>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {contributions.map((c) => {
                      const checked = selectedUris.includes(c.thingUri)
                      const proj = projectMap.get(c.projectUri)
                      return (
                        <label
                          key={c.uri}
                          className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? 'border-primary bg-lavender/40'
                              : 'border-border hover:bg-surface-subtle'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(c.thingUri)}
                            className="mt-1 rounded border-border text-primary focus:ring-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-ink">{c.title}</p>
                            <p className="text-xs text-muted">
                              {proj?.title || 'Proyek'} • {formatDateRange(c.startedAt, c.endedAt)}
                            </p>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>

                <label className="flex items-start gap-2 text-xs text-ink-soft cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEvidence}
                    onChange={(e) => setIncludeEvidence(e.target.checked)}
                    className="mt-0.5 rounded border-border text-primary"
                  />
                  <span>
                    Buka akses baca publik (<code>public: read</code>) untuk bukti terlampir pada kontribusi terpilih. Catatan yang tidak dipilih tetap <strong>privat</strong>.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={publishing || selectedUris.length === 0}
                  className="btn-primary w-full text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {publishing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                  {publishing
                    ? 'Menyimpan & Mengatur ACL Pod…'
                    : 'Publikasikan Portofolio'}
                </button>
              </form>

              {/* Right: Exact Live Preview */}
              <div className="card p-6 bg-surface-subtle/50 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                    Pratinjau Tampilan Penerima
                  </span>
                  <span className="text-xs text-muted">Read-only</span>
                </div>

                <div className="rounded-xl bg-surface border border-border p-5 space-y-4">
                  <div>
                    <h3 className="font-manrope font-bold text-xl text-ink">
                      {title || 'Judul Portofolio Kamu'}
                    </h3>
                    <p className="text-xs text-muted mt-0.5">
                      Oleh <strong className="text-ink">{profileName || webId}</strong>
                    </p>
                    <p className="text-sm text-ink-soft mt-2">
                      {description || 'Pengantar singkat portofolio akan muncul di sini.'}
                    </p>
                  </div>

                  {selectedContributions.length === 0 ? (
                    <p className="text-xs text-muted py-6 text-center border-t border-border">
                      Centang kontribusi di sebelah kiri untuk melihat pratinjau.
                    </p>
                  ) : (
                    <div className="space-y-3 pt-3 border-t border-border">
                      {selectedContributions.map((c) => {
                        const proj = projectMap.get(c.projectUri)
                        return (
                          <div key={c.uri} className="rounded-lg border border-border p-3.5 space-y-1.5">
                            <p className="font-manrope font-semibold text-sm text-ink">{c.title}</p>
                            <p className="text-xs text-primary">
                              {proj?.title || 'Proyek'} • {formatDateRange(c.startedAt, c.endedAt)}
                            </p>
                            <p className="text-xs text-ink-soft line-clamp-2">{c.description}</p>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <EvidenceCountBadge count={c.evidenceUris.length} />
                              <AttestationStatusBadge
                                response={c.attestationUris.length > 0 ? 'confirmed' : 'none'}
                                count={c.attestationUris.length}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Published Portfolios List */}
          <section className="space-y-3">
            <h2 className="font-manrope font-bold text-lg text-ink">
              Portofolio Tersimpan di Solid Pod ({portfolios.length})
            </h2>

            {loadingPortfolios ? (
              <p className="text-sm text-muted">Memuat daftar portofolio…</p>
            ) : portfolios.length === 0 ? (
              <p className="text-sm text-muted">
                Belum ada portofolio yang dipublikasikan.
              </p>
            ) : (
              <div className="space-y-3">
                {portfolios.map((pf) => (
                  <div
                    key={pf.uri}
                    className="card p-5 flex flex-wrap items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-manrope font-bold text-base text-ink">{pf.title}</h3>
                        <VisibilityBadge visibility={pf.visibility} />
                      </div>
                      <p className="text-sm text-ink-soft">{pf.description}</p>
                      <p className="text-xs text-muted">
                        {pf.contributionUris.length} kontribusi • Dibuat {formatDate(pf.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/view?uri=${encodeURIComponent(pf.uri)}`}
                        className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Buka Viewer
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleCopyShare(pf)}
                        className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                      >
                        {copiedId === pf.id ? (
                          <Check className="w-3.5 h-3.5 text-teal" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedId === pf.id ? 'Tersalin' : 'Salin Link'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleAccess(pf)}
                        className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                      >
                        {pf.visibility === 'public' ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Cabut Publik
                          </>
                        ) : (
                          <>
                            <Globe className="w-3.5 h-3.5" />
                            Aktifkan Publik
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectPortfolio(pf)}
                        className="btn-secondary text-xs py-2 px-2.5"
                        title="Lihat Schema.org JSON-LD"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(pf)}
                        className="p-2 rounded-lg text-muted hover:text-coral hover:bg-surface-subtle"
                        title="Hapus portofolio"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {inspectPortfolio && (
        <JsonLdPreviewModal
          isOpen={Boolean(inspectPortfolio)}
          onClose={() => setInspectPortfolio(null)}
          title={inspectPortfolio.title}
          resourceUri={inspectPortfolio.uri}
          jsonLd={portfolioToJsonLd(inspectPortfolio)}
        />
      )}
    </AppShell>
  )
}
