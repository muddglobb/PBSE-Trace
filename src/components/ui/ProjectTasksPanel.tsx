import { categoryLabel } from '@/lib/categoryLabels'
import { useLanguage } from '@/contexts/LanguageContext'
import * as Dialog from '@radix-ui/react-dialog'
import { translateMessage, type UiMessage } from '@/lib/uiMessages'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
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

function TaskStatusPill({
  status,
  hasSubmittedContribution,
}: {
  status: TaskStatus
  hasSubmittedContribution: boolean
}) {
  const { t } = useLanguage()
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-success-surface text-success-ink">
        <CheckCircle2 className="w-3.5 h-3.5" />{t("Selesai", "Complete")}
      </span>
    )
  }
  if (hasSubmittedContribution) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-info-surface text-info-ink">
        <CheckCircle2 className="w-3.5 h-3.5" />{t("Kontribusi tercatat", "Contribution recorded")}
      </span>
    )
  }
  if (status === 'in-progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-warning-surface text-warning-ink">
        <Clock className="w-3.5 h-3.5" />{t("Sedang dikerjakan", "In progress")}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-surface-subtle text-muted">
      <Circle className="w-3.5 h-3.5" />{t("Belum dikerjakan", "To do")}
    </span>
  )
}

export function ProjectTasksPanel({
  project,
  myContributions,
  teamContributions,
  onContributionCreated,
}: ProjectTasksPanelProps) {
  const { t, language, locale } = useLanguage()
  const { session, podUrl, webId } = useSolidAuth()

  const [tasks, setTasks] = useState<ProjectTask[]>([])
  const [assigneeOptions, setAssigneeOptions] = useState<Array<{ webId: string; label: string }>>(
    []
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<UiMessage | null>(null)

  // Assign task form state
  const [showAssignForm, setShowAssignForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assigneeWebId, setAssigneeWebId] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [savingTask, setSavingTask] = useState(false)

  // Complete task -> Contribution modal state
  const [completingTask, setCompletingTask] = useState<ProjectTask | null>(null)
  const completeTrigger = useRef<HTMLButtonElement | null>(null)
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

  const handleOpenCompleteModal = (task: ProjectTask, trigger: HTMLButtonElement) => {
    completeTrigger.current = trigger
    setError(null)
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
          ? [`Tugas "${updated.title}" ditandai selesai.`, `Task "${updated.title}" was marked complete.`]
          : [`Status tugas "${updated.title}" diperbarui.`, `Status updated for task "${updated.title}".`]
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memperbarui status tugas di Pod.'))
    }
  }

  const handleDeleteTask = async (task: ProjectTask) => {
    if (!podUrl) return
    if (!window.confirm(t(`Hapus tugas "${task.title}" dari Solid Pod?`, `Delete task "${task.title}" from Solid Pod?`))) return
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
          <h2 className="font-bold text-lg text-ink flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-primary" />{t("Tugas proyek (", "Project tasks (")}{tasks.length})
          </h2>
          <p className="text-xs text-muted mt-0.5">{t('Berikan tugas kepada anggota proyek. Pilih Selesaikan tugas untuk mencatat kontribusi dan menambahkan bukti.', 'Assign a task to a project member. Choose Complete task to record a contribution and attach evidence.')}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowAssignForm((v) => !v)}
          className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />{t("Beri tugas", "Assign task")}
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void loadTasksAndMembers()} />}
      {message && (
        <div className="rounded-xl bg-success-surface border border-teal/30 px-4 py-3 text-sm text-success-ink">
          {translateMessage(message, language)}
        </div>
      )}

      {/* Assign New Task Form */}
      {showAssignForm && (
        <form
          onSubmit={handleAssignSubmit}
          className="rounded-xl border border-primary/30 bg-surface-subtle/50 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-ink">{t("Beri tugas", "Assign a task")}
            </h3>
            <button
              type="button"
              onClick={() => setShowAssignForm(false)}
              aria-label={t("Tutup formulir tugas", "Close task form")}
              className="p-1 rounded-lg text-muted hover:bg-surface"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-assignee" className="block text-xs font-semibold text-ink mb-1">{t("Penerima tugas (wajib)", "Assignee (required)")}
              </label>
              <select
                id="task-assignee"
                value={assigneeWebId}
                onChange={(e) => setAssigneeWebId(e.target.value)}
                className="w-full text-sm border border-border rounded-xl px-3 py-2 bg-surface"
              >
                {assigneeOptions.map((opt) => (
                  <option key={opt.webId} value={opt.webId}>
                    {opt.webId === webId ? t("Diri sendiri", "Myself") : opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-due" className="block text-xs font-semibold text-ink mb-1">{t("Tenggat waktu (opsional)", "Due date (optional)")}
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
            <label htmlFor="task-title" className="block text-xs font-semibold text-ink mb-1">{t("Judul tugas (wajib)", "Task title (required)")}
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("Contoh: Rancang poster seminar dan siapkan materi publikasi", "Example: Design the seminar poster and prepare the announcement")}
              className="w-full text-sm border border-border rounded-xl px-3 py-2 bg-surface"
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-semibold text-ink mb-1">{t("Rincian dan hasil yang diharapkan (wajib)", "Expected work and outcome (required)")}
            </label>
            <textarea
              id="task-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("Jelaskan hasil yang perlu diserahkan penerima tugas.", "Describe what the assignee should deliver.")}
              className="w-full text-sm border border-border rounded-xl px-3 py-2 bg-surface"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAssignForm(false)}
              className="btn-secondary text-xs py-2 px-3.5"
            >{t("Batal", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={savingTask}
              className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {savingTask && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {savingTask ? t("Menyimpan ke Pod…", "Saving to Pod…") : t("Simpan tugas", "Save task")}
            </button>
          </div>
        </form>
      )}

      {/* Task List */}
      {loading ? (
        <div className="py-6 text-center text-sm text-muted flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />{t("Memuat tugas proyek…", "Loading project tasks…")}
        </div>
      ) : tasks.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">{t("Belum ada tugas di proyek ini.", "No tasks assigned in this project.")}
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
                      <span className="text-xs text-muted">{t("Untuk:", "Assigned to:")}{' '}
                        <strong className="text-ink">
                          {isAssignee ? t('Anda', 'You') : fallbackNameFromWebId(task.assigneeWebId)}
                        </strong>
                      </span>
                      <span className="text-xs text-muted">{t("· Dari:", "· From:")}{' '}
                        {isAssigner ? t('Anda', 'You') : fallbackNameFromWebId(task.assignerWebId)}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-ink">{task.title}</h3>
                  </div>

                  {task.dueAt && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted shrink-0">
                      <Calendar className="w-3.5 h-3.5" />{t("Tenggat ", "Due ")}{formatDate(task.dueAt, locale)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-ink-soft leading-relaxed">{task.description}</p>

                {resultUri && (
                  <div className="rounded-lg bg-surface-subtle px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-soft">{t("Kontribusi terkait:", "Linked contribution:")}{' '}
                      <strong className="text-ink">
                        {linkedContrib?.title || 'Tercatat di Solid Pod'}
                      </strong>
                    </span>
                    {linkedContrib && linkedContrib.contributorWebId === webId ? (
                      <Link
                        to={`/contributions/detail?uri=${encodeURIComponent(linkedContrib.uri)}`}
                        className="text-primary font-semibold hover:underline"
                      >{t("Lihat kontribusi", "View contribution")}
                      </Link>
                    ) : (
                      <Link
                        to={`/attest?uri=${encodeURIComponent(resultUri)}`}
                        className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />{t("Tinjau kontribusi", "Review contribution")}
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
                        onClick={(event) => handleOpenCompleteModal(task, event.currentTarget)}
                        className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />{t("Selesaikan tugas", "Complete task")}
                      </button>
                    )}

                    {/* Assigner actions */}
                    {isAssigner && task.status === 'pending' && !linkedContrib && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(task, 'in-progress')}
                        className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" />{t("Tandai sedang dikerjakan", "Mark in progress")}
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
                        <CheckCircle2 className="w-3.5 h-3.5" />{t("Tandai tugas selesai", "Mark task complete")}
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
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-danger-ink"
                      >
                        <Trash2 className="w-3.5 h-3.5" />{t("Hapus", "Delete")}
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
      <Dialog.Root open={completingTask !== null} onOpenChange={(open) => {
        if (!open && !submittingComplete) setCompletingTask(null)
      }}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-panel" onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (completeTrigger.current?.isConnected) completeTrigger.current.focus()
            else document.getElementById('trace-main')?.focus()
          }}>
          <form
            onSubmit={handleCompleteSubmit}
            className="space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="font-bold text-xl">{t('Selesaikan tugas', 'Complete task')}</Dialog.Title>
                <Dialog.Description className="text-sm text-muted mt-1">{t('Simpan pekerjaan ini sebagai kontribusi di Pod Anda.', 'Save this work as a contribution in your Pod.')}</Dialog.Description>
              </div>
              <button
                type="button"
                onClick={() => setCompletingTask(null)}
                disabled={submittingComplete}
                aria-label={t("Tutup dialog", "Close dialog")}
                className="icon-button"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {error && <ErrorBanner message={error} />}

            <div>
              <label htmlFor="complete-title" className="block text-xs font-semibold text-ink mb-1">{t("Judul kontribusi (wajib)", "Contribution title (required)")}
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
              <label htmlFor="complete-cat" className="block text-xs font-semibold text-ink mb-1">{t("Kategori kontribusi", "Contribution category")}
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
                    {categoryLabel(cat, language)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="complete-desc" className="block text-xs font-semibold text-ink mb-1">{t("Pekerjaan yang Anda selesaikan (wajib)", "What work did you complete? (required)")}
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
              <label htmlFor="complete-output" className="block text-xs font-semibold text-ink mb-1">{t("Hasil pekerjaan (opsional)", "Outcome (optional)")}
              </label>
              <input
                id="complete-output"
                type="text"
                value={contribOutput}
                onChange={(e) => setContribOutput(e.target.value)}
                placeholder={t("Contoh: Poster PNG final dan berkas desain Figma", "Example: Final poster PNG and Figma source file")}
                className="w-full text-sm border border-border rounded-xl px-3.5 py-2 bg-surface"
              />
            </div>

            <div className="rounded-xl bg-surface-subtle p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-ink">{t("Lampirkan tautan bukti (opsional)", "Attach evidence link (optional)")}
              </p>
              <label htmlFor="task-evidence-name" className="block text-sm font-medium">{t('Judul bukti', 'Evidence title')}</label>
              <input
                id="task-evidence-name"
                type="text"
                value={evidenceName}
                onChange={(e) => setEvidenceName(e.target.value)}
                placeholder={t("Judul bukti, misalnya desain poster di Figma", "Evidence title, e.g. Poster design in Figma")}
                className="w-full text-xs border border-border rounded-lg px-3 py-2 bg-surface"
              />
              <label htmlFor="task-evidence-url" className="block text-sm font-medium">{t('Tautan bukti', 'Evidence link')}</label>
              <input
                id="task-evidence-url"
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder={t("https://github.com/... atau https://figma.com/...", "https://github.com/... or https://figma.com/...")}
                className="w-full text-xs border border-border rounded-lg px-3 py-2 bg-surface"
              />
              {evidenceUrl.trim() && (
                <label className="block text-sm font-medium">
                {t('Deskripsi bukti', 'Evidence description')}
                <input
                  type="text"
                  value={evidenceDesc}
                  onChange={(e) => setEvidenceDesc(e.target.value)}
                  placeholder={t("Deskripsi singkat bukti", "Short evidence description")}
                  className="w-full text-xs border border-border rounded-lg px-3 py-2 bg-surface"
                />
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCompletingTask(null)}
                disabled={submittingComplete}
                className="btn-secondary text-xs py-2 px-4"
              >{t("Batal", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={submittingComplete}
                className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {submittingComplete && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {submittingComplete ? t("Menyimpan kontribusi…", "Saving contribution…") : t("Simpan dan selesaikan tugas", "Save and complete task")}
              </button>
            </div>
          </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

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
