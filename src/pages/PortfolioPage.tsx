import { useLanguage } from '@/contexts/LanguageContext'
import { translateMessage, type UiMessage } from '@/lib/uiMessages'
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
  LinkedReviewBadge,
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
  const { t, language, locale } = useLanguage()
  const { session, podUrl, isLoggedIn, podReady, profileName, webId } = useSolidAuth()
  const { projects } = useProjects()
  const { contributions, loading: loadingContribs } = useContributions()

  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [loadingPortfolios, setLoadingPortfolios] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<UiMessage | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedUris, setSelectedUris] = useState<string[]>([])
  const [includeEvidence, setIncludeEvidence] = useState(false)
  const [publishing, setPublishing] = useState(false)

  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [manualShare, setManualShare] = useState<string | null>(null)
  const [publishWarnings, setPublishWarnings] = useState<string[]>([])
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
  const projectCount = new Set(selectedContributions.map((item) => item.projectUri).filter(Boolean)).size
  const evidenceCount = new Set(selectedContributions.flatMap((item) => item.evidenceUris)).size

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
    setPublishWarnings([])
    try {
      const { portfolio, aclWarnings } = await createAndPublishPortfolio(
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
      setIncludeEvidence(false)
      setPublishWarnings(aclWarnings)
      if (aclWarnings.length === 0) {
        setSuccessMsg(['Portofolio terbit. Tautannya siap dibagikan.', 'Portfolio published. The link is ready to share.'])
      }
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mempublikasikan portofolio di Solid Pod.'))
    } finally {
      setPublishing(false)
    }
  }

  const shareUrlFor = (uri: string) =>
    `${window.location.origin}/view?uri=${encodeURIComponent(uri)}`

  const handleCopyShare = async (pf: Portfolio) => {
    const url = shareUrlFor(pf.uri)
    setManualShare(null)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(pf.id)
      setTimeout(() => setCopiedId((current) => current === pf.id ? null : current), 2000)
    } catch {
      setCopiedId(null)
      setManualShare(url)
    }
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
          ? [`Akses publik untuk "${updated.title}" diaktifkan kembali.`, `Public access to "${updated.title}" was restored.`]
          : [`Akses publik untuk "${updated.title}" dicabut.`, `Public access to "${updated.title}" was revoked.`]
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mengubah akses publik portofolio.'))
    }
  }

  const handleDelete = async (pf: Portfolio) => {
    if (!window.confirm(t(`Hapus portofolio "${pf.title}" dari Solid Pod?`, `Delete portfolio "${pf.title}" from Solid Pod?`))) return
    try {
      await deletePortfolio(session, pf)
      setPortfolios((prev) => prev.filter((item) => item.uri !== pf.uri))
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menghapus portofolio.'))
    }
  }

  return (
    <AppShell>
      <div className="trace-page-heading">
        <h1 className="trace-title">{t("Portofolio", "Portfolio")}</h1>
        <p className="text-muted text-sm">{t('Pilih kontribusi yang ingin Anda tampilkan dan periksa pratinjau sebelum memublikasikan.', 'Choose the contributions you want to share and check the preview before publishing.')}
        </p>
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : (
        <div className="space-y-8">
          {error && <ErrorBanner message={error} />}
          {successMsg && (
            <div className="notice notice-success" role="status">
              {translateMessage(successMsg, language)}
            </div>
          )}
          {publishWarnings.length > 0 && (
            <div className="notice notice-warning" role="status">
              <p className="font-semibold">{t('Portofolio terbit, tetapi sebagian izin belum terbuka.', 'Portfolio published with incomplete access.')}</p>
              <p>{t('Periksa item berikut sebelum membagikan tautan.', 'Check these items before sharing the link.')}</p>
              <ul className="mt-2 list-disc ps-5" lang="id">{publishWarnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
            </div>
          )}
          {loadingContribs ? (
            <div className="card p-10 text-center text-sm text-muted flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />{t("Memuat kontribusi…", "Loading contributions…")}
            </div>
          ) : contributions.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="w-12 h-12 text-border" />}
              title={t("Belum ada kontribusi untuk dipilih", "No contributions to select")}
              description={t("Catat kontribusi sebelum membuat portofolio.", "Record a contribution before creating a portfolio.")}
              action={
                <Link to="/contributions?new=1" className="btn-primary text-sm">{t("Catat kontribusi", "Record contribution")}
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handlePublish} className="card p-6 space-y-4">
                <h2 className="font-bold text-lg text-ink">{t("Buat portofolio", "Create a portfolio")}
                </h2>

                <div>
                  <label htmlFor="pf-title" className="block text-xs font-semibold text-ink mb-1">{t("Judul portofolio (wajib)", "Portfolio title (required)")}
                  </label>
                  <input
                    id="pf-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t("Contoh: Portofolio magang", "Example: Internship portfolio")}
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface"
                  />
                </div>

                <div>
                  <label htmlFor="pf-desc" className="block text-xs font-semibold text-ink mb-1">{t("Pengantar singkat (wajib)", "Short introduction (required)")}
                  </label>
                  <textarea
                    id="pf-desc"
                    rows={2}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t("Jelaskan pengalaman atau pekerjaan yang ingin Anda tampilkan.", "Describe the experience or work you want to highlight.")}
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-ink mb-2">{t(`Pilih kontribusi yang ditampilkan (${selectedUris.length} dipilih)`, `Select contributions to display (${selectedUris.length} selected)`)}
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
                              ? 'border-primary bg-accent/40'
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
                              {proj?.title || t('Proyek', 'Project')} • {formatDateRange(c.startedAt, c.endedAt, locale)}
                            </p>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>

                <div className="notice space-y-2">
                  <h3 className="font-semibold">{t('Cakupan akses publik', 'Public access scope')}</h3>
                  <p>{t(
                    `Tautan membuka portofolio dan ${selectedContributions.length} kontribusi terpilih. TRACE juga mencoba membuka konteks ${projectCount} proyek terkait.`,
                    `The link opens the portfolio and ${selectedContributions.length} selected contributions. TRACE also attempts to share context for ${projectCount} related projects.`,
                  )}</p>
                  <label className="flex min-h-11 items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEvidence}
                    onChange={(e) => setIncludeEvidence(e.target.checked)}
                    className="mt-0.5 rounded border-border text-primary"
                  />
                  <span>{t(`Sertakan ${evidenceCount} bukti terlampir dalam akses publik.`, `Include ${evidenceCount} attached evidence items in public access.`)}
                  </span>
                  </label>
                  {!includeEvidence && <p className="text-muted">{t('Bukti yang sudah publik tetap dapat dibaca.', 'Evidence that is already public remains readable.')}</p>}
                </div>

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
                    ? t("Mempublikasikan portofolio…", "Publishing portfolio…")
                    : t("Publikasikan portofolio", "Publish portfolio")}
                </button>
              </form>

              <div className="trace-portfolio-preview space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary">{t("Pratinjau portofolio", "Portfolio preview")}
                  </span>
                  <span className="text-xs text-muted">{t("Hanya baca", "Read only")}</span>
                </div>

                <div className="record-sheet space-y-4">
                  <div>
                    <h3 className="trace-title">
                      {title || t('Judul portofolio', 'Portfolio title')}
                    </h3>
                    <p className="text-xs text-muted mt-0.5">{t("Oleh ", "By ")}<strong className="text-ink">{profileName || webId}</strong>
                    </p>
                    <p className="text-sm text-ink-soft mt-2">
                      {description || t('Pengantar Anda akan muncul di sini.', 'Your introduction appears here.')}
                    </p>
                  </div>

                  {selectedContributions.length === 0 ? (
                    <p className="text-xs text-muted py-6 text-center border-t border-border">{t("Pilih kontribusi untuk melihatnya di sini.", "Select contributions to preview them here.")}
                    </p>
                  ) : (
                    <div className="space-y-3 pt-3 border-t border-border">
                      {selectedContributions.map((c) => {
                        const proj = projectMap.get(c.projectUri)
                        return (
                          <div key={c.uri} className="record-row space-y-1.5">
                            <p className="font-semibold text-sm text-ink">{c.title}</p>
                            <p className="text-xs text-primary">
                              {proj?.title || 'Proyek'} • {formatDateRange(c.startedAt, c.endedAt, locale)}
                            </p>
                            <p className="text-xs text-ink-soft line-clamp-2">{c.description}</p>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <EvidenceCountBadge count={c.evidenceUris.length} />
                              <LinkedReviewBadge count={c.attestationUris.length} />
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
          <section className="space-y-3">
            <h2 className="font-bold text-lg text-ink">{t("Portofolio tersimpan (", "Saved portfolios (")}{portfolios.length})
            </h2>
            {copiedId && <p className="sr-only" role="status">{t('Tautan disalin.', 'Link copied.')}</p>}
            {manualShare && (
              <div className="notice space-y-2">
                <p role="status">{t('Papan klip tidak tersedia. Salin tautan berikut secara manual.', 'Clipboard unavailable. Copy this link manually.')}</p>
                <label className="block">
                  <span className="sr-only">{t('Tautan portofolio', 'Portfolio link')}</span>
                  <input className="form-control w-full" readOnly value={manualShare} onFocus={(event) => event.currentTarget.select()} />
                </label>
              </div>
            )}

            {loadingPortfolios ? (
              <p className="text-sm text-muted">{t("Memuat daftar portofolio…", "Loading portfolios…")}</p>
            ) : portfolios.length === 0 ? (
              <p className="text-sm text-muted">{t("Belum ada portofolio yang dipublikasikan.", "No published portfolios.")}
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
                        <h3 className="font-bold text-base text-ink">{pf.title}</h3>
                        <VisibilityBadge visibility={pf.visibility} />
                      </div>
                      <p className="text-sm text-ink-soft">{pf.description}</p>
                      <p className="text-xs text-muted">
                        {pf.contributionUris.length}{' '}{t('kontribusi', pf.contributionUris.length === 1 ? 'contribution' : 'contributions')} · {t('Dibuat', 'Created')} {formatDate(pf.createdAt, locale)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/view?uri=${encodeURIComponent(pf.uri)}`}
                        className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />{t("Buka portofolio", "View portfolio")}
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
                        {copiedId === pf.id ? t("Tersalin", "Copied") : t("Salin tautan", "Copy link")}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleAccess(pf)}
                        className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                      >
                        {pf.visibility === 'public' ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />{t("Cabut akses publik", "Revoke public access")}
                          </>
                        ) : (
                          <>
                            <Globe className="w-3.5 h-3.5" />{t("Buka akses publik", "Allow public access")}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectPortfolio(pf)}
                        className="btn-secondary text-xs py-2 px-2.5"
                        title={t("Lihat Schema.org JSON-LD", "View Schema.org JSON-LD")}
                      >
                        <Code2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(pf)}
                        className="p-2 rounded-lg text-muted hover:text-danger-ink hover:bg-surface-subtle"
                        title={t("Hapus portofolio", "Delete portfolio")}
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
