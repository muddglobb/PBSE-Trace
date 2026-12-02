import { categoryLabel } from '@/lib/categoryLabels'
import { useLanguage } from '@/contexts/LanguageContext'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { FileText, Loader2, Plus, Search, X } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import {
  LinkedReviewBadge,
  EvidenceCountBadge,
  VisibilityBadge,
} from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { FieldMessage } from '@/components/ui/FieldMessage'
import { LoadingPanel } from '@/components/ui/LoadingPanel'
import { RECORD_PAGE_SIZE, RecordPagination } from '@/components/ui/RecordPagination'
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

function contributionDefaults(projectUri: string): ContributionInput {
  return {
    projectUri,
    title: '',
    description: '',
    category: 'development',
    startedAt: new Date().toISOString().slice(0, 10),
    endedAt: undefined,
    outputSummary: undefined,
    status: 'Recorded',
    visibility: 'private',
  }
}

export default function ContributionsPage() {
  const { t, locale, language } = useLanguage()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, podUrl, webId, isLoggedIn, podReady } = useSolidAuth()
  const { projects, loading: loadingProjects } = useProjects()
  const { contributions, loading, error, refresh, add } = useContributions()

  const prefilledProject = searchParams.get('project') || ''
  const newRequested = searchParams.get('new') === '1'
  const [showForm, setShowForm] = useState(newRequested)
  const { register, handleSubmit, reset, getValues, setValue, formState: { errors, isSubmitting: saving } } = useForm<z.input<typeof contributionInputSchema>, unknown, ContributionInput>({
    resolver: zodResolver(contributionInputSchema),
    defaultValues: contributionDefaults(prefilledProject),
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  const projectMap = new Map(projects.map((p) => [p.thingUri, p]))

  useEffect(() => {
    if (newRequested) setShowForm(true)
  }, [newRequested])

  useEffect(() => {
    if (!showForm || projects.length === 0) return
    const chosen = getValues('projectUri')
    if (projects.some((item) => item.thingUri === chosen)) return
    const preferred = projects.find((item) => item.thingUri === prefilledProject)
    setValue('projectUri', preferred?.thingUri ?? projects[0].thingUri)
  }, [getValues, prefilledProject, projects, setValue, showForm])

  const handleOpenNew = () => {
    reset(contributionDefaults(prefilledProject || projects[0]?.thingUri || ''))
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

  const saveContribution = async (values: ContributionInput) => {
    setFormError(null)
    try {
      const targetProject = projectMap.get(values.projectUri)
      const isTeamProject = Boolean(
        targetProject &&
          (targetProject.members.length > 0 ||
            targetProject.sharedSourceUri ||
            targetProject.visibility === 'public')
      )

      const created = await add({
        ...values,
        visibility:
          values.visibility === 'private' && isTeamProject
            ? 'collaborator'
            : values.visibility,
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
      navigate(`/contributions/detail?uri=${encodeURIComponent(created.uri)}&add=evidence`)
    } catch (err) {
      setFormError(describeSolidError(err, 'Gagal menyimpan kontribusi ke Solid Pod.'))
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

  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / RECORD_PAGE_SIZE) - 1))
  const visibleRecords = filtered.slice(currentPage * RECORD_PAGE_SIZE, (currentPage + 1) * RECORD_PAGE_SIZE)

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
            <form noValidate onSubmit={handleSubmit(saveContribution)} className="card p-6 space-y-5 border-primary/30" aria-busy={saving}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-lg text-ink">{t("Catat kontribusi", "Record a contribution")}</h2>
                  <p className="text-sm text-muted">{t('Catatan proyek tim dapat dibaca rekan proyek. Anda bisa menambahkan bukti setelah menyimpan.', 'Team project records can be read by teammates. You can add evidence after saving.')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseForm}
                  aria-label={t("Tutup formulir", "Close form")}
                  className="icon-button"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && <ErrorBanner message={formError} />}

              {!loadingProjects && projects.length === 0 ? (
                <div className="rounded-xl bg-warning-surface text-warning-ink p-4 text-sm flex flex-wrap items-center justify-between gap-3">
                  <span>{t("Buat proyek sebelum mencatat kontribusi.", "Create a project before recording a contribution.")}</span>
                  <Link to="/projects?new=1&continue=contribution" className="btn-secondary inline-flex items-center">{t("Buat proyek", "Create a project")}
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

                          {...register("projectUri")}
                          className="form-control w-full"
                          aria-invalid={Boolean(errors.projectUri)}
                          aria-describedby={errors.projectUri ? "contrib-project-error" : undefined}
                      >
                        {projects.map((p) => (
                          <option key={p.uri} value={p.thingUri}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                        <FieldMessage id="contrib-project-error" message={errors.projectUri?.message} />
                    </div>

                    <div>
                      <label htmlFor="contrib-category" className="block text-xs font-semibold text-ink mb-1.5">{t("Kategori kontribusi (wajib)", "Contribution category (required)")}
                      </label>
                      <select
                        id="contrib-category"

                          {...register("category")}
                          className="form-control w-full"
                          aria-invalid={Boolean(errors.category)}
                          aria-describedby={errors.category ? "contrib-category-error" : undefined}
                      >
                        {CONTRIBUTION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {categoryLabel(cat, language)}
                          </option>
                        ))}
                      </select>
                        <FieldMessage id="contrib-category-error" message={errors.category?.message} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contrib-title" className="block text-xs font-semibold text-ink mb-1.5">{t("Judul kontribusi (wajib)", "Contribution title (required)")}
                    </label>
                    <input
                      id="contrib-title"
                      type="text"
                      required
                      placeholder={t("Contoh: Merancang alur pendaftaran", "Example: Designed the sign-up flow")}

                        {...register("title")}
                        className="form-control w-full"
                        aria-invalid={Boolean(errors.title)}
                        aria-describedby={errors.title ? "contrib-title-error" : undefined}
                    />
                      <FieldMessage id="contrib-title-error" message={errors.title?.message} />
                  </div>

                  <div>
                    <label htmlFor="contrib-desc" className="block text-xs font-semibold text-ink mb-1.5">{t("Deskripsi pekerjaan (wajib)", "Work description (required)")}
                    </label>
                    <textarea
                      id="contrib-desc"
                      rows={3}
                      required
                      placeholder={t("Jelaskan pekerjaan dan tanggung jawab yang Anda tangani.", "Describe the work you handled and your responsibilities.")}

                        {...register("description")}
                        className="form-control w-full"
                        aria-invalid={Boolean(errors.description)}
                        aria-describedby={errors.description ? "contrib-desc-error" : undefined}
                    />
                      <FieldMessage id="contrib-desc-error" message={errors.description?.message} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contrib-start" className="block text-xs font-semibold text-ink mb-1.5">{t("Tanggal mulai (wajib)", "Start date (required)")}
                      </label>
                      <input
                        id="contrib-start"
                        type="date"
                        required

                          {...register("startedAt")}
                          className="form-control w-full"
                          aria-invalid={Boolean(errors.startedAt)}
                          aria-describedby={errors.startedAt ? "contrib-start-error" : undefined}
                      />
                        <FieldMessage id="contrib-start-error" message={errors.startedAt?.message} />
                    </div>

                    <div>
                      <label htmlFor="contrib-end" className="block text-xs font-semibold text-ink mb-1.5">{t("Tanggal selesai (opsional)", "End date (optional)")}
                      </label>
                      <input
                        id="contrib-end"
                        type="date"

                          {...register("endedAt")}
                          className="form-control w-full"
                          aria-invalid={Boolean(errors.endedAt)}
                          aria-describedby={errors.endedAt ? "contrib-end-error" : undefined}
                      />
                        <FieldMessage id="contrib-end-error" message={errors.endedAt?.message} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contrib-output" className="block text-xs font-semibold text-ink mb-1.5">{t("Hasil pekerjaan (opsional)", "Outcome (optional)")}
                    </label>
                    <input
                      id="contrib-output"
                      type="text"
                      placeholder={t("Contoh: Formulir pendaftaran, daftar peserta, laporan evaluasi", "Example: Registration form, participant list, evaluation report")}

                        {...register("outputSummary")}
                        className="form-control w-full"
                        aria-invalid={Boolean(errors.outputSummary)}
                        aria-describedby={errors.outputSummary ? "contrib-output-error" : undefined}
                    />
                      <FieldMessage id="contrib-output-error" message={errors.outputSummary?.message} />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button type="button" onClick={handleCloseForm} className="btn-secondary text-sm">{t("Batal", "Cancel")}
                    </button>
                    <button
                      type="submit"
                      disabled={saving || loadingProjects || projects.length === 0}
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
                  onChange={(e) => { setSearch(e.target.value); setPage(0) }}
                  placeholder={t("Cari judul, deskripsi, atau proyek…", "Search by title, description, or project…")}
                  className="w-full text-sm border border-border rounded-xl pl-10 pr-4 py-2 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <select
                aria-label={t("Filter kategori", "Filter by category")}
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setPage(0) }}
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
            <LoadingPanel label={t("Memuat kontribusi dari Solid Pod…", "Loading contributions from Solid Pod…")} />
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
              {visibleRecords.map((c) => {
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
              <RecordPagination page={currentPage} total={filtered.length} onChange={setPage} />
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
