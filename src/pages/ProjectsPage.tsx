import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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

const CATEGORY_LABELS: Record<string, string> = {
  course: 'Tugas Kuliah',
  organization: 'Organisasi Mahasiswa',
  committee: 'Kepanitiaan / Acara',
  research: 'Riset / Lab',
  competition: 'Kompetisi',
  internship: 'Magang',
  volunteer: 'Relawan',
  personal: 'Proyek Mandiri',
  other: 'Lainnya',
}

const ACCENT_TILES = [
  'bg-lavender text-primary',
  'bg-sky text-teal',
  'bg-[#DDF5EF] text-[#145E55]',
  'bg-[#FFF1C7] text-[#694A08]',
  'bg-[#FCE8E3] text-[#8E3C31]',
]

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
  const [searchParams, setSearchParams] = useSearchParams()
  const { isLoggedIn, podReady } = useSolidAuth()
  const { projects, loading, error, refresh, add, toggleArchive, remove } = useProjects()
  const { contributions } = useContributions()

  const [showForm, setShowForm] = useState(() => searchParams.get('new') === '1')
  const [form, setForm] = useState<ProjectInput>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [inspectProject, setInspectProject] = useState<Project | null>(null)

  const handleOpenNew = () => {
    setForm(emptyForm)
    setFormError(null)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    if (searchParams.has('new')) {
      searchParams.delete('new')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const parsed = projectInputSchema.safeParse(form)
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Periksa kembali isian form.')
      return
    }

    setSaving(true)
    try {
      await add(parsed.data)
      setForm(emptyForm)
      handleCloseForm()
    } catch (err) {
      setFormError(describeSolidError(err, 'Gagal menyimpan proyek ke Solid Pod.'))
    } finally {
      setSaving(false)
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

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">Proyek</h1>
          <p className="text-muted text-sm mt-1">
            Kelompokkan kontribusimu berdasarkan mata kuliah, organisasi, riset, atau kepanitiaan.
          </p>
        </div>
        {isLoggedIn && podReady && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/projects/join"
              className="btn-secondary inline-flex items-center gap-2 text-sm py-2.5 px-4"
            >
              <UserPlus className="w-4 h-4" />
              Gabung Proyek
            </Link>
            <button
              type="button"
              onClick={handleOpenNew}
              className="btn-primary inline-flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Buat Proyek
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
            <form onSubmit={handleSubmit} className="card p-6 space-y-5 border-primary/30">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-manrope font-bold text-lg text-ink">Buat Proyek Baru</h2>
                  <p className="text-xs text-muted">
                    Disimpan sebagai <code className="text-ink">schema:Project</code> +{' '}
                    <code className="text-ink">schema:OrganizationRole</code> di Pod kamu (privat secara default).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseForm}
                  aria-label="Tutup form"
                  className="p-1.5 rounded-lg text-muted hover:bg-surface-subtle"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && <ErrorBanner message={formError} />}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-title" className="block text-xs font-semibold text-ink mb-1.5">
                    Nama proyek (wajib)
                  </label>
                  <input
                    id="proj-title"
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Contoh: Seminar Teknologi Kampus 2026"
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div>
                  <label htmlFor="proj-category" className="block text-xs font-semibold text-ink mb-1.5">
                    Kategori (wajib)
                  </label>
                  <select
                    id="proj-category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat] || cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-role" className="block text-xs font-semibold text-ink mb-1.5">
                    Peran kamu di proyek ini (wajib)
                  </label>
                  <input
                    id="proj-role"
                    type="text"
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="Contoh: Koordinator Acara / Frontend Developer"
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div>
                  <label htmlFor="proj-org" className="block text-xs font-semibold text-ink mb-1.5">
                    Organisasi / Instansi (opsional)
                  </label>
                  <input
                    id="proj-org"
                    type="text"
                    value={form.organizationName ?? ''}
                    onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                    placeholder="Contoh: BEM Fakultas / Lab Rekayasa Perangkat Lunak"
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div>
                  <label htmlFor="proj-start" className="block text-xs font-semibold text-ink mb-1.5">
                    Tanggal mulai (wajib)
                  </label>
                  <input
                    id="proj-start"
                    type="date"
                    required
                    value={form.startedAt}
                    onChange={(e) => setForm({ ...form, startedAt: e.target.value })}
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div>
                  <label htmlFor="proj-end" className="block text-xs font-semibold text-ink mb-1.5">
                    Tanggal selesai (kosongkan jika masih berjalan)
                  </label>
                  <input
                    id="proj-end"
                    type="date"
                    value={form.endedAt ?? ''}
                    onChange={(e) => setForm({ ...form, endedAt: e.target.value || undefined })}
                    className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="proj-desc" className="block text-xs font-semibold text-ink mb-1.5">
                  Deskripsi singkat proyek (wajib)
                </label>
                <textarea
                  id="proj-desc"
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Jelaskan konteks kegiatan atau tujuan proyek ini secara ringkas."
                  className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label htmlFor="proj-visibility" className="block text-xs font-semibold text-ink mb-1.5">
                  Akses bergabung untuk orang lain (Solid ACL)
                </label>
                <select
                  id="proj-visibility"
                  value={form.visibility}
                  onChange={(e) =>
                    setForm({ ...form, visibility: e.target.value as ProjectInput['visibility'] })
                  }
                  className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="private">Privat — hanya saya (bisa ubah nanti di Detail Proyek)</option>
                  <option value="collaborator">Khusus diundang — undang rekan lewat WebID setelah dibuat</option>
                  <option value="public">Terbuka via link undangan — siapa saja yang punya link bisa bergabung</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={handleCloseForm} className="btn-secondary text-sm">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Menyimpan ke Pod…' : 'Simpan Proyek'}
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
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari proyek atau peran…"
                  className="w-full text-sm border border-border rounded-xl pl-10 pr-4 py-2 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft cursor-pointer">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                Tampilkan proyek diarsipkan
              </label>
            </div>
          )}

          {/* Project List */}
          {loading ? (
            <div className="card p-12 text-center text-sm text-muted flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              Memuat proyek dari Solid Pod…
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="w-12 h-12 text-border" />}
              title={projects.length === 0 ? 'Belum ada proyek' : 'Tidak ada proyek yang cocok'}
              description={
                projects.length === 0
                  ? 'Mulai dari aktivitas yang sedang atau pernah kamu kerjakan — mata kuliah, kepanitiaan, organisasi, atau riset.'
                  : 'Coba ubah kata kunci pencarian atau centang opsi proyek diarsipkan.'
              }
              action={
                projects.length === 0 && (
                  <button
                    type="button"
                    onClick={handleOpenNew}
                    className="btn-primary text-sm inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Buat Proyek Pertama
                  </button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((project, idx) => {
                const count = contributions.filter((c) =>
                  contributionBelongsToProject(c.projectUri, project)
                ).length
                const tileStyle = ACCENT_TILES[idx % ACCENT_TILES.length]
                return (
                  <div
                    key={project.uri}
                    className="card p-5 flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tileStyle}`}>
                            <FolderOpen className="w-5 h-5" />
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-muted">
                              {CATEGORY_LABELS[project.category] || project.category}
                            </span>
                            {(project.sharedSourceUri || project.members.length > 0) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky text-teal">
                                <Users className="w-3 h-3" />
                                {project.sharedSourceUri
                                  ? 'Gabung'
                                  : `${project.members.length + 1} anggota`}
                              </span>
                            )}
                            {project.status === 'Archived' && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface-subtle text-muted">
                                Diarsipkan
                              </span>
                            )}
                          </div>
                        </div>
                        <VisibilityBadge visibility={project.visibility} />
                      </div>

                      <Link
                        to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                        className="font-manrope font-bold text-lg text-ink hover:text-primary transition-colors block mb-1"
                      >
                        {project.title}
                      </Link>
                      <p className="text-xs font-medium text-ink-soft mb-2">
                        Peran: {project.role}
                        {project.organizationName ? ` • ${project.organizationName}` : ''}
                      </p>
                      <p className="text-sm text-muted line-clamp-2 mb-3">{project.description}</p>
                      <div className="flex items-center gap-4 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateRange(project.startedAt, project.endedAt)}
                        </span>
                        <span className="font-semibold text-ink-soft">{count} kontribusi</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Lihat detail →
                      </Link>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setInspectProject(project)}
                          className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary"
                          title="Lihat Schema.org JSON-LD"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          Schema
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleArchive(project, project.status !== 'Archived')}
                          className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          {project.status === 'Archived' ? 'Aktifkan' : 'Arsipkan'}
                        </button>
                        {count === 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Hapus proyek "${project.title}" dari Solid Pod?`)) {
                                void remove(project)
                              }
                            }}
                            className="inline-flex items-center gap-1 text-xs text-muted hover:text-coral"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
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
