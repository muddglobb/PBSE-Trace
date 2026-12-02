import { categoryLabel } from '@/lib/categoryLabels'
import { useLanguage } from '@/contexts/LanguageContext'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FileText, Loader2, Plus, Search, X } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import {
  LinkedReviewBadge,
  EvidenceCountBadge,
  VisibilityBadge,
} from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useProjects } from '@/hooks/useProjects'
import { useContributions } from '@/hooks/useContributions'
import { describeSolidError } from '@/lib/solid'
import { formatDateRange } from '@/lib/utils'
import { contributionBelongsToProject } from '@/services/projectService'
import {
  resolveProjectTeammates,
  syncMyProjectTeamFeed,
} from '@/services/projectFeedService'
import {
  CONTRIBUTION_CATEGORIES,
  contributionInputSchema,
  type ContributionInput,
} from '@/lib/validation'

export default function ContributionsPage() {
  const { t, locale, language } = useLanguage()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, podUrl, webId, isLoggedIn, podReady } = useSolidAuth()
  const { projects, loading: loadingProjects } = useProjects()
  const { contributions, loading, error, refresh, add } = useContributions()

  const prefilledProject = searchParams.get('project') || ''
  const [showForm, setShowForm] = useState(() => searchParams.get('new') === '1')
  const [form, setForm] = useState<ContributionInput>({
    projectUri: prefilledProject,
    title: '',
    description: '',
    category: 'development',
    startedAt: new Date().toISOString().slice(0, 10),
    endedAt: undefined,
    outputSummary: undefined,
    status: 'Recorded',
    visibility: 'private',
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  const projectMap = new Map(projects.map((p) => [p.thingUri, p]))

  const handleOpenNew = () => {
    setForm({
      projectUri: prefilledProject || projects[0]?.thingUri || '',
      title: '',
      description: '',
      category: 'development',
      startedAt: new Date().toISOString().slice(0, 10),
      endedAt: undefined,
      outputSummary: undefined,
      status: 'Recorded',
      visibility: 'private',
    })
    setFormError(null)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    if (searchParams.has('new') || searchParams.has('project')) {
      searchParams.delete('new')
      searchParams.delete('project')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const effectiveProjectUri = form.projectUri || projects[0]?.thingUri || ''
    const parsed = contributionInputSchema.safeParse({
      ...form,
      projectUri: effectiveProjectUri,
    })

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Periksa kembali isian kontribusi.')
      return
    }

    setSaving(true)
    try {
      const targetProject = projectMap.get(parsed.data.projectUri)
      const isTeamProject = Boolean(
        targetProject &&
          (targetProject.members.length > 0 ||
            targetProject.sharedSourceUri ||
            targetProject.visibility === 'public')
      )

      const created = await add({
        ...parsed.data,
        visibility:
          parsed.data.visibility === 'private' && isTeamProject
            ? 'collaborator'
            : parsed.data.visibility,
      })

      // Automatically sync per-project team feed & grant read ACL to teammates
      if (targetProject && podUrl && webId) {
        const teammates = await resolveProjectTeammates(targetProject, webId, session.fetch).catch(
          () => []
        )
        if (teammates.length > 0 || targetProject.visibility === 'public') {
          const allMyInProject = [
            created,
            ...contributions.filter((c) => contributionBelongsToProject(c.projectUri, targetProject)),
          ]
          await syncMyProjectTeamFeed(
            session,
            podUrl,
            targetProject,
            allMyInProject,
            teammates.map((t) => t.webId)
          ).catch(() => {})
        }
      }

      handleCloseForm()
      navigate(`/contributions/detail?uri=${encodeURIComponent(created.uri)}`)
    } catch (err) {
      setFormError(describeSolidError(err, 'Gagal menyimpan kontribusi ke Solid Pod.'))
    } finally {
      setSaving(false)
    }
  }

  const filtered = contributions.filter((c) => {
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    const projName = projectMap.get(c.projectUri)?.title ?? ''
    return (
      c.title.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      projName.toLowerCase().includes(q)
    )
  })

  return (
    <AppShell>
      <div className="trace-page-heading flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="trace-title">{t("Kontribusi", "Contributions")}</h1>
          <p className="text-muted text-sm mt-1">{t("Catat pekerjaan dan hasil yang Anda capai dalam setiap proyek.", "Record what you did and the results you delivered in each project.")}
          </p>
        </div>
        {isLoggedIn && podReady && (
          <button
            type="button"
            onClick={handleOpenNew}
            className="btn-primary inline-flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />{t("Catat kontribusi", "Record contribution")}
          </button>
        )}
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={() => void refresh()} />}

          {/* Quick Log Contribution Form */}
          {showForm && (
            <form onSubmit={handleSubmit} className="card p-6 space-y-5 border-primary/30">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-lg text-ink">{t("Catat kontribusi", "Record a contribution")}</h2>
                  <p className="text-xs text-muted">{t('Catatan tersimpan dengan akses privat. Setelah menyimpan, tambahkan bukti atau minta konfirmasi rekan.', 'Your record is private by default. After saving, you can add evidence or request a peer review.')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseForm}
                  aria-label={t("Tutup formulir", "Close form")}
                  className="p-1.5 rounded-lg text-muted hover:bg-surface-subtle"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && <ErrorBanner message={formError} />}

              {!loadingProjects && projects.length === 0 ? (
                <div className="rounded-xl bg-[#FFF1C7] text-[#694A08] p-4 text-sm flex flex-wrap items-center justify-between gap-3">
                  <span>{t("Buat proyek sebelum mencatat kontribusi.", "Create a project before recording a contribution.")}</span>
                  <Link to="/projects?new=1" className="font-semibold underline">{t("Buat proyek", "Create a project")}
                  </Link>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contrib-project" className="block text-xs font-semibold text-ink mb-1.5">{t("Proyek (wajib)", "Project (required)")}
                      </label>
                      <select
                        id="contrib-project"
                        required
                        value={form.projectUri || projects[0]?.thingUri || ''}
                        onChange={(e) => setForm({ ...form, projectUri: e.target.value })}
                        className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                      >
                        {projects.map((p) => (
                          <option key={p.uri} value={p.thingUri}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="contrib-category" className="block text-xs font-semibold text-ink mb-1.5">{t("Kategori kontribusi (wajib)", "Contribution category (required)")}
                      </label>
                      <select
                        id="contrib-category"
                        value={form.category}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            category: e.target.value as ContributionInput['category'],
                          })
                        }
                        className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                      >
                        {CONTRIBUTION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {categoryLabel(cat, language)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contrib-title" className="block text-xs font-semibold text-ink mb-1.5">{t("Judul kontribusi (wajib)", "Contribution title (required)")}
                    </label>
                    <input
                      id="contrib-title"
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder={t("Contoh: Merancang alur pendaftaran dan pendataan kehadiran lokakarya", "Example: Designed the workshop registration and attendance flow")}
                      className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>

                  <div>
                    <label htmlFor="contrib-desc" className="block text-xs font-semibold text-ink mb-1.5">{t("Deskripsi pekerjaan (wajib)", "Work description (required)")}
                    </label>
                    <textarea
                      id="contrib-desc"
                      rows={3}
                      required
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder={t("Jelaskan pekerjaan dan tanggung jawab yang Anda tangani.", "Describe the work you handled and your responsibilities.")}
                      className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contrib-start" className="block text-xs font-semibold text-ink mb-1.5">{t("Tanggal mulai (wajib)", "Start date (required)")}
                      </label>
                      <input
                        id="contrib-start"
                        type="date"
                        required
                        value={form.startedAt}
                        onChange={(e) => setForm({ ...form, startedAt: e.target.value })}
                        className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>

                    <div>
                      <label htmlFor="contrib-end" className="block text-xs font-semibold text-ink mb-1.5">{t("Tanggal selesai (opsional)", "End date (optional)")}
                      </label>
                      <input
                        id="contrib-end"
                        type="date"
                        value={form.endedAt ?? ''}
                        onChange={(e) => setForm({ ...form, endedAt: e.target.value || undefined })}
                        className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contrib-output" className="block text-xs font-semibold text-ink mb-1.5">{t("Hasil pekerjaan (opsional)", "Outcome (optional)")}
                    </label>
                    <input
                      id="contrib-output"
                      type="text"
                      value={form.outputSummary ?? ''}
                      onChange={(e) => setForm({ ...form, outputSummary: e.target.value })}
                      placeholder={t("Contoh: Formulir pendaftaran, daftar peserta, laporan evaluasi", "Example: Registration form, participant list, evaluation report")}
                      className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button type="button" onClick={handleCloseForm} className="btn-secondary text-sm">{t("Batal", "Cancel")}
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-60"
                    >
                      {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                      {saving ? t("Menyimpan ke Pod…", "Saving to Pod…") : t("Simpan dan tambah bukti", "Save and add evidence")}
                    </button>
                  </div>
                </>
              )}
            </form>
          )}

          {/* Search & Category Filter */}
          {contributions.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("Cari judul, deskripsi, atau proyek…", "Search by title, description, or project…")}
                  className="w-full text-sm border border-border rounded-xl pl-10 pr-4 py-2 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <select
                aria-label={t("Filter kategori", "Filter by category")}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-sm border border-border rounded-xl px-3.5 py-2 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="all">{t("Semua kategori", "All categories")}</option>
                {CONTRIBUTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabel(cat, language)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* List */}
          {loading ? (
            <div className="card p-12 text-center text-sm text-muted flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />{t("Memuat kontribusi dari Solid Pod…", "Loading contributions from Solid Pod…")}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-12 h-12 text-border" />}
              title={
                contributions.length === 0
                  ? t("Belum ada kontribusi", "No contributions yet")
                  : t("Tidak ada kontribusi yang cocok", "No matching contributions")
              }
              description={
                contributions.length === 0
                  ? t("Catat kontribusi pertama Anda. Bukti dapat ditambahkan setelah catatan tersimpan.", "Record your first contribution in your Solid Pod. You can add evidence after saving.")
                  : t("Ubah kata kunci atau filter kategori.", "Change your search terms or category filter.")
              }
              action={
                contributions.length === 0 && (
                  <button
                    type="button"
                    onClick={handleOpenNew}
                    className="btn-primary text-sm inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />{t("Catat kontribusi pertama", "Record your first contribution")}
                  </button>
                )
              }
            />
          ) : (
            <div className="record-list">
              {filtered.map((c) => {
                const project = projectMap.get(c.projectUri)
                return (
                  <Link
                    key={c.uri}
                    to={`/contributions/detail?uri=${encodeURIComponent(c.uri)}`}
                    className="record-row transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                      <h3 className="font-bold text-base text-ink">{c.title}</h3>
                      <span className="text-xs text-muted">
                        {formatDateRange(c.startedAt, c.endedAt, locale)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-primary mb-2">
                      {project ? project.title : t("Proyek", "Projects")} • {categoryLabel(c.category, language)}
                    </p>
                    <p className="text-sm text-ink-soft line-clamp-2 mb-3">{c.description}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <EvidenceCountBadge count={c.evidenceUris.length} />
                      <LinkedReviewBadge count={c.attestationUris.length} />
                      <VisibilityBadge visibility={c.visibility} />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
