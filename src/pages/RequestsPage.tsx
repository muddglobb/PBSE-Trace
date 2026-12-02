import { useLanguage } from '@/contexts/LanguageContext'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Inbox,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { AttestationStatusBadge, EvidenceCountBadge } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { loadInboxSnapshot, type InboxSnapshot } from '@/services/inboxService'
import { describeSolidError } from '@/lib/solid'
import { fallbackNameFromWebId, formatDate, formatDateRange } from '@/lib/utils'

type InboxTab = 'tasks' | 'reviews' | 'history'

export default function RequestsPage() {
  const { t, locale } = useLanguage()
  const { session, podUrl, isLoggedIn, podReady } = useSolidAuth()
  const [snapshot, setSnapshot] = useState<InboxSnapshot | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<InboxTab>('tasks')

  const refresh = useCallback(async () => {
    if (!isLoggedIn || !podUrl || !podReady) return
    setLoading(true)
    setError(null)
    try {
      const data = await loadInboxSnapshot(session, podUrl)
      setSnapshot(data)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memuat inbox permintaan & tugas dari Solid Pod.'))
    } finally {
      setLoading(false)
    }
  }, [session, podUrl, isLoggedIn, podReady])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const openTaskCount =
    snapshot?.assignedTasks.filter(
      (t) => t.task.status !== 'completed' && !t.fulfilledContribution
    ).length ?? 0
  const pendingReviewCount = snapshot?.pendingReviews.length ?? 0
  const historyCount =
    (snapshot?.writtenAttestations.length ?? 0) + (snapshot?.receivedAttestations.length ?? 0)

  return (
    <AppShell>
      <div className="trace-page-heading flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="trace-title">{t("Permintaan dan tugas", "Requests and tasks")}
          </h1>
          <p className="text-muted text-sm mt-1">{t("Lihat tugas Anda, tinjau kontribusi rekan, dan periksa riwayat konfirmasi.", "Find tasks assigned to you, review teammates’ contributions, and see past reviews.")}
          </p>
        </div>

        {isLoggedIn && podReady && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void refresh()}
            className="btn-secondary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />{t("Muat ulang", "Refresh")}
          </button>
        )}
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={() => void refresh()} />}

          {snapshot && snapshot.warnings.length > 0 && (
            <div className="rounded-xl bg-[#FFF1C7] border border-[#F4C95D]/60 px-4 py-3 text-xs text-[#694A08] space-y-1">
              {snapshot.warnings.map((w, i) => (
                <p key={i}>• {w}</p>
              ))}
            </div>
          )}
          <div className="trace-tabs" role="tablist" aria-label={t("Kategori permintaan", "Request category")}>
            {(
              [
                {
                  id: 'tasks',
                  label: t("Tugas Anda", "Assigned to you"),
                  count: openTaskCount,
                  icon: ClipboardCheck,
                },
                {
                  id: 'reviews',
                  label: t("Perlu konfirmasi Anda", "Awaiting your review"),
                  count: pendingReviewCount,
                  icon: BadgeCheck,
                },
                {
                  id: 'history',
                  label: t("Riwayat konfirmasi", "Review history"),
                  count: historyCount,
                  icon: Inbox,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold transition-colors"
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      selected ? 'bg-primary text-white' : 'bg-surface-subtle text-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              )
            })}
          </div>

          {loading && !snapshot ? (
            <div className="card p-12 text-center text-sm text-muted flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />{t("Memuat tugas dan aktivitas dari Solid Pod…", "Loading tasks and activity from Solid Pods…")}
            </div>
          ) : (
            <>
              {/* Tab 1: Assigned Tasks */}
              {activeTab === 'tasks' && (
                <section className={snapshot?.assignedTasks.length ? 'record-list' : undefined}>
                  {!snapshot || snapshot.assignedTasks.length === 0 ? (
                    <EmptyState
                      icon={<ClipboardCheck className="w-12 h-12 text-border" />}
                      title={t("Belum ada tugas untuk Anda", "No tasks assigned to you")}
                      description={t("Tugas yang diberikan kepada Anda di proyek aktif muncul di sini.", "Tasks assigned to you in active projects appear here.")}
                      action={
                        <Link to="/projects" className="btn-secondary text-sm">{t("Lihat proyek", "View projects")}
                        </Link>
                      }
                    />
                  ) : (
                    snapshot.assignedTasks.map(({ task, project, assignerName, fulfilledContribution }) => {
                      const isDone = task.status === 'completed' || Boolean(fulfilledContribution)
                      return (
                        <article key={task.uri} className="record-row space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {isDone ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#DDF5EF] text-[#145E55]">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {task.status === 'completed' ? t("Selesai", "Complete") : t("Kontribusi tercatat", "Contribution recorded")}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#FFF1C7] text-[#694A08]">
                                    <Clock className="w-3.5 h-3.5" />
                                    {task.status === 'in-progress' ? t("Sedang dikerjakan", "In progress") : t("Belum dikerjakan", "To do")}
                                  </span>
                                )}
                                <span className="text-xs font-semibold text-primary">
                                  {project.title}
                                </span>
                              </div>
                              <h2 className="font-bold text-base text-ink">
                                {task.title}
                              </h2>
                              <p className="text-xs text-muted">{t("Dari: ", "From: ")}{assignerName}</p>
                            </div>

                            {task.dueAt && (
                              <span className="inline-flex items-center gap-1 text-xs text-muted">
                                <Calendar className="w-3.5 h-3.5" />{t("Tenggat ", "Due ")}{formatDate(task.dueAt, locale)}
                              </span>
                            )}
                          </div>

                          <p className="text-sm text-ink-soft">{task.description}</p>

                          <div className="pt-2 border-t border-border/70 flex justify-end">
                            <Link
                              to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                              className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                            >
                              {isDone ? t("Lihat di proyek", "View in project") : t("Buka proyek untuk menyelesaikan tugas", "Open project to complete task")}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </article>
                      )
                    })
                  )}
                </section>
              )}

              {/* Tab 2: Teammate Contributions Awaiting Your Confirmation */}
              {activeTab === 'reviews' && (
                <section className="space-y-3">
                  {!snapshot || snapshot.pendingReviews.length === 0 ? (
                    <EmptyState
                      icon={<BadgeCheck className="w-12 h-12 text-border" />}
                      title={t("Belum ada kontribusi yang menunggu konfirmasi Anda", "No contributions awaiting your review")}
                      description={t("Kontribusi yang dibagikan rekan satu proyek muncul di sini untuk ditinjau.", "Contributions teammates share in your projects appear here for review.")}
                      action={
                        <Link to="/attest" className="btn-secondary text-sm">{t("Tinjau lewat URI kontribusi", "Review using a contribution URI")}
                        </Link>
                      }
                    />
                  ) : (
                    snapshot.pendingReviews.map(({ item, project }) => {
                      const c = item.contribution
                      return (
                        <article key={c.uri} className="card p-5 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="text-xs font-semibold bg-sky text-teal px-2.5 py-0.5 rounded-full">
                                  {item.authorName}
                                  {item.authorRole ? ` • ${item.authorRole}` : ''}
                                </span>
                                <span className="text-xs font-medium text-primary">
                                  {project.title}
                                </span>
                              </div>
                              <h2 className="font-bold text-base text-ink">
                                {c.title}
                              </h2>
                            </div>
                            <span className="text-xs text-muted">
                              {formatDateRange(c.startedAt, c.endedAt, locale)}
                            </span>
                          </div>

                          <p className="text-sm text-ink-soft line-clamp-3">{c.description}</p>

                          <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                            <EvidenceCountBadge count={item.evidences.length} />
                            <Link
                              to={`/attest?uri=${encodeURIComponent(c.uri)}`}
                              className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />{t("Tinjau kontribusi", "Review contribution")}
                            </Link>
                          </div>
                        </article>
                      )
                    })
                  )}
                </section>
              )}

              {/* Tab 3: Attestation History */}
              {activeTab === 'history' && (
                <section className="space-y-6">
                  <div className="space-y-3">
                    <h2 className="font-bold text-base text-ink">{t("Konfirmasi yang diterima (", "Reviews received (")}{snapshot?.receivedAttestations.length ?? 0})
                    </h2>
                    {!snapshot || snapshot.receivedAttestations.length === 0 ? (
                      <div className="card p-6 text-sm text-muted text-center">{t("Belum ada konfirmasi rekan yang tertaut pada kontribusi Anda.", "No peer reviews are linked to your contributions.")}
                      </div>
                    ) : (
                      snapshot.receivedAttestations.map(({ attestation, contribution }) => (
                        <div key={attestation.uri} className="card p-4 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <AttestationStatusBadge response={attestation.response} />
                            <span className="text-xs text-muted">
                              {formatDate(attestation.createdAt, locale)}
                            </span>
                          </div>
                          <Link
                            to={`/contributions/detail?uri=${encodeURIComponent(contribution.uri)}`}
                            className="font-semibold text-sm text-ink hover:text-primary block"
                          >
                            {contribution.title}
                          </Link>
                          <p className="text-xs text-ink-soft">{t("Oleh:", "By:")}{' '}
                            <strong>
                              {attestation.attesterName ||
                                fallbackNameFromWebId(attestation.attesterWebId)}
                            </strong>{' '}
                            — {attestation.scopeDescription}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-3">
                    <h2 className="font-bold text-base text-ink">{t("Konfirmasi yang diberikan (", "Reviews you submitted (")}{snapshot?.writtenAttestations.length ?? 0})
                    </h2>
                    {!snapshot || snapshot.writtenAttestations.length === 0 ? (
                      <div className="card p-6 text-sm text-muted text-center">{t("Anda belum memberikan konfirmasi.", "You haven’t submitted a review yet.")}
                      </div>
                    ) : (
                      snapshot.writtenAttestations.map((att) => (
                        <div key={att.uri} className="card p-4 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <AttestationStatusBadge response={att.response} />
                            <span className="text-xs text-muted">{formatDate(att.createdAt, locale)}</span>
                          </div>
                          <p className="text-sm font-medium text-ink">{att.scopeDescription}</p>
                          {att.comment && (
                            <p className="text-xs text-ink-soft italic">&ldquo;{att.comment}&rdquo;</p>
                          )}
                          <p className="text-[11px] font-mono text-muted break-all">{t("Kontribusi: ", "Contribution: ")}{att.contributionUri}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </AppShell>
  )
}
