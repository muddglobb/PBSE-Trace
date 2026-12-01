import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Code2,
  Loader2,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { ErrorBanner } from '@/components/ui/PodConnectPrompt'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import {
  completeTaskAsContribution,
  createProjectTask,
  deleteProjectTask,
  listProjectTasks,
  updateProjectTaskStatus,
} from '@/services/taskService'
import {
  resolveProjectTeammates,
  type TeammateContributionItem,
} from '@/services/projectFeedService'
import { taskToJsonLd } from '@/lib/jsonld'
import { describeSolidError } from '@/lib/solid'
import { fallbackNameFromWebId, formatDate, toThingUrl } from '@/lib/utils'
import { CONTRIBUTION_CATEGORIES, type ContributionInput } from '@/lib/validation'
import type { Contribution, Project, ProjectTask, TaskStatus } from '@/types'

interface ProjectTasksPanelProps {
  project: Project
  myContributions: Contribution[]
  teamContributions: TeammateContributionItem[]
  onContributionCreated?: () => void
}

const CATEGORY_LABELS: Record<string, string> = {
  research: 'Riset',
  development: 'Pengembangan / Teknis',
  design: 'Desain',
  coordination: 'Koordinasi',
  writing: 'Penulisan / Dokumentasi',
  operations: 'Operasional',
  analysis: 'Analisis Data',
  communication: 'Komunikasi / Humas',
  logistics: 'Logistik',
  other: 'Lainnya',
}

function TaskStatusPill({
  status,
  hasSubmittedContribution,
}: {
  status: TaskStatus
  hasSubmittedContribution: boolean
}) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#DDF5EF] text-[#145E55]">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Selesai
      </span>
    )
  }
  if (hasSubmittedContribution) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#E1EDFF] text-[#214D71]">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Kontribusi tercatat
      </span>
    )
  }
  if (status === 'in-progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FFF1C7] text-[#694A08]">
        <Clock className="w-3.5 h-3.5" />
        Sedang dikerjakan
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-[#F0EFF5] text-[#505267]">
      <Circle className="w-3.5 h-3.5" />
      Belum dikerjakan
    </span>
  )
}

export function ProjectTasksPanel({
  project,
  myContributions,
  teamContributions,
  onContributionCreated,
}: ProjectTasksPanelProps) {
  const { session, podUrl, webId } = useSolidAuth()

  const [tasks, setTasks] = useState<ProjectTask[]>([])
  const [assigneeOptions, setAssigneeOptions] = useState<Array<{ webId: string; label: string }>>(
    []
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  // Assign task form state
  const [showAssignForm, setShowAssignForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assigneeWebId, setAssigneeWebId] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [savingTask, setSavingTask] = useState(false)

  // Complete task -> Contribution modal state
  const [completingTask, setCompletingTask] = useState<ProjectTask | null>(null)
  const [contribTitle, setContribTitle] = useState('')
  const [contribDesc, setContribDesc] = useState('')
  const [contribCategory, setContribCategory] = useState<ContributionInput['category']>('development')
  const [contribOutput, setContribOutput] = useState('')
  const [evidenceName, setEvidenceName] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [evidenceDesc, setEvidenceDesc] = useState('')
  const [submittingComplete, setSubmittingComplete] = useState(false)

  const [inspectTask, setInspectTask] = useState<ProjectTask | null>(null)

  // Map task thingUri -> linked contribution (either mine or from teammate feed)
  const contributionByTaskUri = useMemo(() => {
    const map = new Map<string, Contribution>()
    for (const c of myContributions) {
      if (c.taskUri) map.set(toThingUrl(c.taskUri, 'it'), c)
    }
    for (const item of teamContributions) {
      if (item.contribution.taskUri) {
        map.set(toThingUrl(item.contribution.taskUri, 'it'), item.contribution)
      }
    }
    return map
  }, [myContributions, teamContributions])

  const loadTasksAndMembers = useCallback(async () => {
    if (!podUrl || !webId) return
    setLoading(true)
    setError(null)
    try {
      const [fetchedTasks, teammates] = await Promise.all([
        listProjectTasks(session, podUrl, project),
        resolveProjectTeammates(project, webId, session.fetch).catch(() => []),
      ])
      setTasks(fetchedTasks)

      const options: Array<{ webId: string; label: string }> = [
        { webId, label: `Diri sendiri (${fallbackNameFromWebId(webId)})` },
        ...teammates.map((m) => ({
          webId: m.webId,
          label: `${fallbackNameFromWebId(m.webId)}${m.role ? ` • ${m.role}` : ''}`,
        })),
      ]
      setAssigneeOptions(options)
      setAssigneeWebId((prev) => prev || options[0]?.webId || webId)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memuat daftar tugas proyek dari Solid Pod.'))
    } finally {
      setLoading(false)
    }
  }, [session, podUrl, webId, project])

  useEffect(() => {
    void loadTasksAndMembers()
  }, [loadTasksAndMembers])

  const handleAssignSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!podUrl) return
    setSavingTask(true)
    setError(null)
    setMessage(null)
    try {
      const created = await createProjectTask(session, podUrl, project, {
        title,
        description,
        assigneeWebId: assigneeWebId || webId || '',
        dueAt: dueAt || undefined,
      })
      setTasks((prev) => [created, ...prev])
      setTitle('')
      setDescription('')
      setDueAt('')
      setShowAssignForm(false)
      setMessage('Tugas berhasil disimpan sebagai schema:Action dan dibagikan ke rekan proyek.')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal membuat tugas di Solid Pod.'))
    } finally {
      setSavingTask(false)
    }
  }

  const handleOpenCompleteModal = (task: ProjectTask) => {
    setCompletingTask(task)
    setContribTitle(task.title)
    setContribDesc(task.description)
    setContribCategory('development')
    setContribOutput('')
    setEvidenceName('')
    setEvidenceUrl('')
    setEvidenceDesc('')
    setError(null)
  }

  const handleCompleteSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!completingTask || !podUrl) return
    setSubmittingComplete(true)
    setError(null)
    setMessage(null)
    try {
      const today = new Date().toISOString().slice(0, 10)
      const optionalEvidence =
        evidenceUrl.trim() && evidenceName.trim()
          ? {
              name: evidenceName.trim(),
              externalUrl: evidenceUrl.trim(),
              description: evidenceDesc.trim() || `Bukti penyelesaian tugas: ${completingTask.title}`,
              visibility: 'collaborator' as const,
            }
          : undefined

      const { updatedTask } = await completeTaskAsContribution(
        session,
        podUrl,
        project,
        completingTask,
        {
          projectUri: project.thingUri,
          title: contribTitle,
          description: contribDesc,
          category: contribCategory,
          startedAt: completingTask.assignedAt.slice(0, 10) || today,
          endedAt: today,
          outputSummary: contribOutput.trim() || undefined,
          status: 'Recorded',
          visibility: 'collaborator',
        },
        myContributions,
        optionalEvidence
      )

      setTasks((prev) => prev.map((t) => (t.uri === updatedTask.uri ? updatedTask : t)))
      setCompletingTask(null)
      setMessage(
        'Tugas selesai! Catatan kontribusi (schema:CreativeWork) otomatis disimpan di Pod kamu dan dibagikan ke tim proyek.'
      )
      onContributionCreated?.()
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menyelesaikan tugas menjadi kontribusi.'))
    } finally {
      setSubmittingComplete(false)
    }
  }

  const handleStatusChange = async (
    task: ProjectTask,
    nextStatus: TaskStatus,
    resultContributionUri?: string
  ) => {
    setError(null)
    setMessage(null)
    try {
      const updated = await updateProjectTaskStatus(
        session,
        task,
        nextStatus,
        resultContributionUri
      )
      setTasks((prev) => prev.map((t) => (t.uri === updated.uri ? updated : t)))
      setMessage(
        nextStatus === 'completed'
          ? `Tugas "${updated.title}" ditandai selesai (CompletedActionStatus).`
          : `Status tugas "${updated.title}" diperbarui.`
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memperbarui status tugas di Pod.'))
    }
  }

  const handleDeleteTask = async (task: ProjectTask) => {
    if (!podUrl) return
    if (!window.confirm(`Hapus tugas "${task.title}" dari Solid Pod kamu?`)) return
    setError(null)
    try {
      await deleteProjectTask(session, podUrl, project, task)
      setTasks((prev) => prev.filter((t) => t.uri !== task.uri))
      setMessage('Tugas berhasil dihapus.')
    } catch (err) {
      setError(describeSolidError(err, 'Gagal menghapus tugas.'))
    }
  }

  return (
    <section className="card p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-manrope font-bold text-lg text-ink flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-primary" />
            Tugas Proyek ({tasks.length})
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Delegasikan tugas (<code className="text-ink">schema:Action</code>) ke anggota proyek. Tekan{' '}
            <strong>Selesaikan Tugas</strong> untuk langsung mengubahnya menjadi catatan kontribusi + bukti.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAssignForm((v) => !v)}
          className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Beri Tugas
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void loadTasksAndMembers()} />}
      {message && (
        <div className="rounded-xl bg-[#DDF5EF] border border-teal/30 px-4 py-3 text-sm text-[#145E55]">
          {message}
        </div>
      )}

      {/* Assign New Task Form */}
      {showAssignForm && (
        <form
          onSubmit={handleAssignSubmit}
          className="rounded-xl border border-primary/30 bg-surface-subtle/50 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-manrope font-semibold text-sm text-ink">
              Delegasikan Tugas Baru
            </h3>
            <button
              type="button"
              onClick={() => setShowAssignForm(false)}
              aria-label="Tutup form tugas"
              className="p-1 rounded-lg text-muted hover:bg-surface"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-assignee" className="block text-xs font-semibold text-ink mb-1">
                Diberikan kepada (wajib)
              </label>
              <select
                id="task-assignee"
                value={assigneeWebId}
                onChange={(e) => setAssigneeWebId(e.target.value)}
                className="w-full text-sm border border-border rounded-xl px-3 py-2 bg-surface"
              >
                {assigneeOptions.map((opt) => (
                  <option key={opt.webId} value={opt.webId}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-due" className="block text-xs font-semibold text-ink mb-1">
                Tenggat waktu (opsional)
              </label>
              <input
                id="task-due"
                type="date"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full text-sm border border-border rounded-xl px-3 py-2 bg-surface"
              />
            </div>
          </div>

          <div>
            <label htmlFor="task-title" className="block text-xs font-semibold text-ink mb-1">
              Judul tugas (wajib)
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Desain poster seminar & siapkan materi publikasi"
              className="w-full text-sm border border-border rounded-xl px-3 py-2 bg-surface"
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-semibold text-ink mb-1">
              Rincian / ekspektasi hasil (wajib)
            </label>
            <textarea
              id="task-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan hasil yang diharapkan agar penerima mudah mendokumentasikannya sebagai kontribusi."
              className="w-full text-sm border border-border rounded-xl px-3 py-2 bg-surface"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAssignForm(false)}
              className="btn-secondary text-xs py-2 px-3.5"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingTask}
              className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {savingTask && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {savingTask ? 'Menyimpan ke Pod…' : 'Simpan Tugas'}
            </button>
          </div>
        </form>
      )}

      {/* Task List */}
      {loading ? (
        <div className="py-6 text-center text-sm text-muted flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          Memuat tugas proyek…
        </div>
      ) : tasks.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">
          Belum ada tugas yang didelegasikan di proyek ini.
        </p>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const isAssigner = task.assignerWebId === webId
            const isAssignee = task.assigneeWebId === webId
            const linkedContrib = contributionByTaskUri.get(task.thingUri)
            const resultUri = task.resultContributionUri ?? linkedContrib?.thingUri
            const isFinishedByAssignee = Boolean(linkedContrib) || task.status === 'completed'

            return (
              <article
                key={task.uri}
                className="rounded-xl border border-border bg-surface p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <TaskStatusPill
                        status={task.status}
                        hasSubmittedContribution={Boolean(linkedContrib)}
                      />
                      <span className="text-xs text-muted">
                        Untuk:{' '}
                        <strong className="text-ink">
                          {isAssignee ? 'Kamu' : fallbackNameFromWebId(task.assigneeWebId)}
                        </strong>
                      </span>
                      <span className="text-xs text-muted">
                        • Dari:{' '}
                        {isAssigner ? 'Kamu' : fallbackNameFromWebId(task.assignerWebId)}
                      </span>
                    </div>
                    <h3 className="font-manrope font-bold text-base text-ink">{task.title}</h3>
                  </div>

                  {task.dueAt && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted shrink-0">
                      <Calendar className="w-3.5 h-3.5" />
                      Tenggat {formatDate(task.dueAt)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-ink-soft leading-relaxed">{task.description}</p>

                {resultUri && (
                  <div className="rounded-lg bg-surface-subtle px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-soft">
                      Hasil kontribusi:{' '}
                      <strong className="text-ink">
                        {linkedContrib?.title || 'Tercatat di Solid Pod'}
                      </strong>
                    </span>
                    {linkedContrib && linkedContrib.contributorWebId === webId ? (
                      <Link
                        to={`/contributions/detail?uri=${encodeURIComponent(linkedContrib.uri)}`}
                        className="text-primary font-semibold hover:underline"
                      >
                        Lihat Kontribusi →
                      </Link>
                    ) : (
                      <Link
                        to={`/attest?uri=${encodeURIComponent(resultUri)}`}
                        className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Tinjau &amp; Konfirmasi
                      </Link>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Primary action for assignee: Complete Task -> Create Contribution */}
                    {isAssignee && !isFinishedByAssignee && (
                      <button
                        type="button"
                        onClick={() => handleOpenCompleteModal(task)}
                        className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selesaikan Tugas
                      </button>
                    )}

                    {/* Assigner actions */}
                    {isAssigner && task.status === 'pending' && !linkedContrib && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(task, 'in-progress')}
                        className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" />
                        Tandai Dikerjakan
                      </button>
                    )}

                    {isAssigner && task.status !== 'completed' && linkedContrib && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleStatusChange(task, 'completed', linkedContrib.thingUri)
                        }
                        className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Tandai Tugas Selesai
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectTask(task)}
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      JSON-LD
                    </button>
                    {isAssigner && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteTask(task)}
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-coral"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Complete Task -> Contribution Modal */}
      {completingTask && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complete-task-title"
        >
          <form
            onSubmit={handleCompleteSubmit}
            className="bg-surface rounded-2xl border border-border shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="complete-task-title" className="font-manrope font-bold text-lg text-ink">
                  Selesaikan Tugas &amp; Catat Kontribusi
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Tugas ini akan langsung tersimpan sebagai <code className="text-ink">schema:CreativeWork</code> di Solid Pod kamu dan tampil di Kontribusi Rekan Tim.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompletingTask(null)}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg text-muted hover:bg-surface-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="complete-title" className="block text-xs font-semibold text-ink mb-1">
                Judul kontribusi (wajib)
              </label>
              <input
                id="complete-title"
                type="text"
                required
                value={contribTitle}
                onChange={(e) => setContribTitle(e.target.value)}
                className="w-full text-sm border border-border rounded-xl px-3.5 py-2 bg-surface"
              />
            </div>

            <div>
              <label htmlFor="complete-cat" className="block text-xs font-semibold text-ink mb-1">
                Kategori kontribusi
              </label>
              <select
                id="complete-cat"
                value={contribCategory}
                onChange={(e) =>
                  setContribCategory(e.target.value as ContributionInput['category'])
                }
                className="w-full text-sm border border-border rounded-xl px-3.5 py-2 bg-surface"
              >
                {CONTRIBUTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat] || cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="complete-desc" className="block text-xs font-semibold text-ink mb-1">
                Apa yang sudah kamu kerjakan? (wajib)
              </label>
              <textarea
                id="complete-desc"
                rows={3}
                required
                value={contribDesc}
                onChange={(e) => setContribDesc(e.target.value)}
                className="w-full text-sm border border-border rounded-xl px-3.5 py-2 bg-surface"
              />
            </div>

            <div>
              <label htmlFor="complete-output" className="block text-xs font-semibold text-ink mb-1">
                Output / hasil nyata (opsional)
              </label>
              <input
                id="complete-output"
                type="text"
                value={contribOutput}
                onChange={(e) => setContribOutput(e.target.value)}
                placeholder="Contoh: Poster final PNG & file desain Figma siap publikasi"
                className="w-full text-sm border border-border rounded-xl px-3.5 py-2 bg-surface"
              />
            </div>

            <div className="rounded-xl bg-surface-subtle p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-ink">
                Lampirkan link bukti sekarang (opsional)
              </p>
              <input
                type="text"
                value={evidenceName}
                onChange={(e) => setEvidenceName(e.target.value)}
                placeholder="Nama bukti (contoh: Desain Figma Poster)"
                className="w-full text-xs border border-border rounded-lg px-3 py-2 bg-surface"
              />
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://github.com/... atau https://figma.com/..."
                className="w-full text-xs border border-border rounded-lg px-3 py-2 bg-surface"
              />
              {evidenceUrl.trim() && (
                <input
                  type="text"
                  value={evidenceDesc}
                  onChange={(e) => setEvidenceDesc(e.target.value)}
                  placeholder="Deskripsi singkat bukti"
                  className="w-full text-xs border border-border rounded-lg px-3 py-2 bg-surface"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCompletingTask(null)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingComplete}
                className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {submittingComplete && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {submittingComplete ? 'Menyimpan Kontribusi…' : 'Simpan & Selesaikan Tugas'}
              </button>
            </div>
          </form>
        </div>
      )}

      {inspectTask && (
        <JsonLdPreviewModal
          isOpen={Boolean(inspectTask)}
          onClose={() => setInspectTask(null)}
          title={inspectTask.title}
          resourceUri={inspectTask.uri}
          jsonLd={taskToJsonLd(inspectTask)}
        />
      )}
    </section>
  )
}
