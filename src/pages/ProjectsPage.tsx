import { categoryLabel } from '@/lib/categoryLabels'
import { useLanguage } from '@/contexts/LanguageContext'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { FieldMessage } from '@/components/ui/FieldMessage'
import { LoadingPanel } from '@/components/ui/LoadingPanel'
import { RECORD_PAGE_SIZE, RecordPagination } from '@/components/ui/RecordPagination'
import {
  Archive,
  Calendar,
  Code2,
  FolderOpen,
  Loader2,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { VisibilityBadge } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useProjects } from '@/hooks/useProjects'
import { useContributions } from '@/hooks/useContributions'
import { contributionBelongsToProject } from '@/services/projectService'
import { projectToJsonLd } from '@/lib/jsonld'
import { describeSolidError } from '@/lib/solid'
import { formatDateRange } from '@/lib/utils'
import { PROJECT_CATEGORIES, projectInputSchema, type ProjectInput } from '@/lib/validation'
import type { Project } from '@/types'

const emptyForm: ProjectInput = {
  title: '',
  category: 'course',
  description: '',
  startedAt: new Date().toISOString().slice(0, 10),
  endedAt: undefined,
  role: '',
  organizationName: undefined,
  visibility: 'private',
}

export default function ProjectsPage() {
  const { t, locale, language } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const continueContribution = searchParams.get('continue') === 'contribution'
  const { isLoggedIn, podReady } = useSolidAuth()
  const { projects, loading, error, refresh, add, toggleArchive, remove } = useProjects()
  const { contributions } = useContributions()

  const [showForm, setShowForm] = useState(() => searchParams.get('new') === '1')
  const { register, handleSubmit, reset, formState: { errors, isSubmitting: saving } } = useForm<z.input<typeof projectInputSchema>, unknown, ProjectInput>({
    resolver: zodResolver(projectInputSchema),
    defaultValues: emptyForm,
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [showArchived, setShowArchived] = useState(false)
  const [inspectProject, setInspectProject] = useState<Project | null>(null)

  const handleOpenNew = () => {
    reset(emptyForm)
    setFormError(null)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    if (searchParams.has('new')) {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous)
        next.delete('new')
        next.delete('continue')
        return next
      }, { replace: true })
    }
  }

  const saveProject = async (values: ProjectInput) => {
    setFormError(null)
    try {
      const project = await add(values)
      if (continueContribution) {
        navigate(`/contributions?new=1&project=${encodeURIComponent(project.thingUri)}`, { replace: true })
        return
      }
      reset(emptyForm)
      handleCloseForm()
    } catch (err) {
      setFormError(describeSolidError(err, 'Gagal menyimpan proyek ke Solid Pod.'))
    }
  }

  const filtered = projects.filter((p) => {
    if (!showArchived && p.status === 'Archived') return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      p.title.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q) ||
      (p.organizationName || '').toLowerCase().includes(q)
    )
  })

  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / RECORD_PAGE_SIZE) - 1))
  const visibleRecords = filtered.slice(currentPage * RECORD_PAGE_SIZE, (currentPage + 1) * RECORD_PAGE_SIZE)

  return (
    <AppShell>
      <div className="trace-page-heading flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="trace-title">{t("Proyek", "Projects")}</h1>
          <p className="text-muted text-sm mt-1">{t("Kelompokkan kontribusi berdasarkan mata kuliah, organisasi, riset, atau kepanitiaan.", "Organise contributions by course, organisation, research project, or event.")}
          </p>
        </div>
        {isLoggedIn && podReady && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/projects/join"
              className="btn-secondary inline-flex items-center gap-2 text-sm py-2.5 px-4"
            >
              <UserPlus className="w-4 h-4" />{t("Gabung ke proyek", "Join project")}
            </Link>
            <button
              type="button"
              onClick={handleOpenNew}
              className="btn-primary inline-flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />{t("Buat proyek", "Create project")}
            </button>
          </div>
        )}
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={() => void refresh()} />}

          {/* Create Project Form */}
          {showForm && (
            <form noValidate onSubmit={handleSubmit(saveProject)} className="card p-6 space-y-5 border-primary/30" aria-busy={saving}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-lg text-ink">{t("Buat proyek", "Create a project")}</h2>
                  <p className="text-xs text-muted">{t("Disimpan sebagai ", "Saved as ")}<code className="text-ink">schema:Project</code> +{' '}
                    <code className="text-ink">schema:OrganizationRole</code>{t(" di Solid Pod Anda.", " in your Solid Pod.")}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-title" className="block text-xs font-semibold text-ink mb-1.5">{t("Nama proyek (wajib)", "Project name (required)")}
                  </label>
                  <input
                    id="proj-title"
                    type="text"
                    required
                    placeholder={t("Contoh: Seminar kampus", "Example: Campus seminar")}

                      {...register("title")}
                      className="form-control w-full"
                      aria-invalid={Boolean(errors.title)}
                      aria-describedby={errors.title ? "proj-title-error" : undefined}
                  />
                    <FieldMessage id="proj-title-error" message={errors.title?.message} />
                </div>

                <div>
                  <label htmlFor="proj-category" className="block text-xs font-semibold text-ink mb-1.5">{t("Kategori (wajib)", "Category (required)")}
                  </label>
                  <select
                    id="proj-category"

                      {...register("category")}
                      className="form-control w-full"
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={errors.category ? "proj-category-error" : undefined}
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {categoryLabel(cat, language)}
                      </option>
                    ))}
                  </select>
                    <FieldMessage id="proj-category-error" message={errors.category?.message} />
                </div>

                <div>
                  <label htmlFor="proj-role" className="block text-xs font-semibold text-ink mb-1.5">{t("Peran Anda (wajib)", "Your role in this project (required)")}
                  </label>
                  <input
                    id="proj-role"
                    type="text"
                    required
                    placeholder={t("Contoh: Koordinator acara", "Example: Event coordinator")}

                      {...register("role")}
                      className="form-control w-full"
                      aria-invalid={Boolean(errors.role)}
                      aria-describedby={errors.role ? "proj-role-error" : undefined}
                  />
                    <FieldMessage id="proj-role-error" message={errors.role?.message} />
                </div>

                <div>
                  <label htmlFor="proj-org" className="block text-xs font-semibold text-ink mb-1.5">{t("Organisasi atau instansi (opsional)", "Organisation (optional)")}
                  </label>
                  <input
                    id="proj-org"
                    type="text"
                    placeholder={t("Contoh: BEM fakultas", "Example: Student council")}

                      {...register("organizationName")}
                      className="form-control w-full"
                      aria-invalid={Boolean(errors.organizationName)}
                      aria-describedby={errors.organizationName ? "proj-org-error" : undefined}
                  />
                    <FieldMessage id="proj-org-error" message={errors.organizationName?.message} />
                </div>

                <div>
                  <label htmlFor="proj-start" className="block text-xs font-semibold text-ink mb-1.5">{t("Tanggal mulai (wajib)", "Start date (required)")}
                  </label>
                  <input
                    id="proj-start"
                    type="date"
                    required

                      {...register("startedAt")}
                      className="form-control w-full"
                      aria-invalid={Boolean(errors.startedAt)}
                      aria-describedby={errors.startedAt ? "proj-start-error" : undefined}
                  />
                    <FieldMessage id="proj-start-error" message={errors.startedAt?.message} />
                </div>

                <div>
                  <label htmlFor="proj-end" className="block text-xs font-semibold text-ink mb-1.5">{t("Tanggal selesai (kosongkan jika masih berjalan)", "End date (leave blank if ongoing)")}
                  </label>
                  <input
                    id="proj-end"
                    type="date"

                      {...register("endedAt")}
                      className="form-control w-full"
                      aria-invalid={Boolean(errors.endedAt)}
                      aria-describedby={errors.endedAt ? "proj-end-error" : undefined}
                  />
                    <FieldMessage id="proj-end-error" message={errors.endedAt?.message} />
                </div>
              </div>

              <div>
                <label htmlFor="proj-desc" className="block text-xs font-semibold text-ink mb-1.5">{t("Deskripsi proyek (wajib)", "Project description (required)")}
                </label>
                <textarea
                  id="proj-desc"
                  rows={3}
                  required
                  placeholder={t("Jelaskan kegiatan dan tujuan proyek secara singkat.", "Briefly describe the project and its objectives.")}

                    {...register("description")}
                    className="form-control w-full"
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? "proj-desc-error" : undefined}
                />
                  <FieldMessage id="proj-desc-error" message={errors.description?.message} />
              </div>

              <div>
                <label htmlFor="proj-visibility" className="block text-xs font-semibold text-ink mb-1.5">{t("Siapa yang dapat bergabung", "Who can join")}
                </label>
                <select
                  id="proj-visibility"

                    {...register("visibility")}
                    className="form-control w-full"
                    aria-invalid={Boolean(errors.visibility)}
                    aria-describedby={errors.visibility ? "proj-visibility-error" : undefined}
                >
                  <option value="private">{t("Privat. Hanya Anda yang dapat mengakses proyek.", "Private. Only you can access the project.")}</option>
                  <option value="collaborator">{t("Khusus undangan. Undang rekan lewat WebID setelah menyimpan.", "Invite only. Invite teammates by WebID after saving.")}</option>
                  <option value="public">{t("Terbuka lewat tautan. Siapa pun yang memiliki tautan undangan dapat bergabung.", "Open by link. Anyone with the invitation link can join.")}</option>
                </select>
                  <FieldMessage id="proj-visibility-error" message={errors.visibility?.message} />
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
                  {saving ? t('Menyimpan ke Pod…', 'Saving to Pod…') : continueContribution ? t('Simpan dan catat kontribusi', 'Save and record contribution') : t('Simpan proyek', 'Save project')}
                </button>
              </div>
            </form>
          )}

          {/* Filter Bar */}
          {projects.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(0) }}
                  placeholder={t("Cari proyek atau peran…", "Search by project or role…")}
                  className="w-full text-sm border border-border rounded-xl pl-10 pr-4 py-2 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <label className="inline-flex min-h-11 items-center gap-2 text-xs font-medium text-ink-soft cursor-pointer">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => { setShowArchived(e.target.checked); setPage(0) }}
                  className="rounded border-border text-primary focus:ring-primary"
                />{t("Tampilkan proyek yang diarsipkan", "Show archived projects")}
              </label>
            </div>
          )}

          {/* Project List */}
          {loading ? (
            <LoadingPanel label={t("Memuat proyek dari Solid Pod…", "Loading projects from Solid Pod…")} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="w-12 h-12 text-border" />}
              title={projects.length === 0 ? t("Belum ada proyek", "No projects yet") : t("Tidak ada proyek yang cocok", "No matching projects")}
              description={
                projects.length === 0
                  ? t("Buat proyek untuk mata kuliah, kepanitiaan, organisasi, atau riset Anda.", "Create a project for a course, event, organisation, or research work.")
                  : t("Ubah kata kunci atau tampilkan proyek yang diarsipkan.", "Change your search terms or show archived projects.")
              }
              action={
                projects.length === 0 && (
                  <button
                    type="button"
                    onClick={handleOpenNew}
                    className="btn-primary text-sm inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />{t("Buat proyek pertama", "Create your first project")}
                  </button>
                )
              }
            />
          ) : (
            <div className="record-list">
              {visibleRecords.map((project) => {
                const count = contributions.filter((c) =>
                  contributionBelongsToProject(c.projectUri, project)
                ).length
                return (
                  <div
                    key={project.uri}
                    className="record-row project-row"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex flex-wrap items-center gap-x-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded bg-accent text-primary">
                            <FolderOpen className="w-5 h-5" />
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-muted">
                              {categoryLabel(project.category, language)}
                            </span>
                            {(project.sharedSourceUri || project.members.length > 0) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-info-surface text-teal">
                                <Users className="w-3 h-3" />
                                {project.sharedSourceUri
                                  ? t('Bergabung', 'Joined')
                                  : t(`${project.members.length + 1} anggota`, `${project.members.length + 1} members`)}
                              </span>
                            )}
                            {project.status === 'Archived' && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface-subtle text-muted">{t("Diarsipkan", "Archived")}
                              </span>
                            )}
                          </div>
                        </div>
                        <VisibilityBadge visibility={project.visibility} />
                      </div>

                      <Link
                        to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                        className="font-bold text-lg text-ink hover:text-primary transition-colors block mb-1"
                      >
                        {project.title}
                      </Link>
                      <p className="text-xs font-medium text-ink-soft mb-2">{t("Peran: ", "Role: ")}{project.role}
                        {project.organizationName ? ` • ${project.organizationName}` : ''}
                      </p>
                      <p className="text-sm text-muted line-clamp-2 mb-3">{project.description}</p>
                      <div className="flex items-center gap-4 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateRange(project.startedAt, project.endedAt, locale)}
                        </span>
                        <span className="font-semibold text-ink-soft">{t(`${count} kontribusi`, count === 1 ? '1 contribution' : `${count} contributions`)}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                        className="text-xs font-semibold text-primary hover:underline"
                      >{t("Lihat detail", "View details")}
                      </Link>
                      <div className="flex flex-wrap items-center gap-x-3">
                        <button
                          type="button"
                          onClick={() => setInspectProject(project)}
                          className="inline-flex min-h-11 items-center gap-1 text-xs text-muted hover:text-primary"
                          title={t("Lihat Schema.org JSON-LD", "View Schema.org JSON-LD")}
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          Schema
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleArchive(project, project.status !== 'Archived')}
                          className="inline-flex min-h-11 items-center gap-1 text-xs text-muted hover:text-ink"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          {project.status === 'Archived' ? t('Pulihkan proyek', 'Restore project') : t("Arsipkan", "Archive")}
                        </button>
                        {count === 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(t(`Hapus proyek "${project.title}" dari Solid Pod?`, `Delete project "${project.title}" from Solid Pod?`))) {
                                void remove(project)
                              }
                            }}
                            className="inline-flex min-h-11 items-center gap-1 text-xs text-muted hover:text-danger-ink"
                          >
                            <Trash2 className="w-3.5 h-3.5" />{t("Hapus", "Delete")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
              <RecordPagination page={currentPage} total={filtered.length} onChange={setPage} />
            </div>
          )}
        </div>
      )}

      {inspectProject && (
        <JsonLdPreviewModal
          isOpen={Boolean(inspectProject)}
          onClose={() => setInspectProject(null)}
          title={inspectProject.title}
          resourceUri={inspectProject.uri}
          jsonLd={projectToJsonLd(inspectProject)}
        />
      )}
    </AppShell>
  )
}
