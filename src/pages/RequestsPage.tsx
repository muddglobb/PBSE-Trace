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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">
            Permintaan &amp; Tugas Masuk
          </h1>
          <p className="text-muted text-sm mt-1">
            Pantau tugas proyek yang didelegasikan ke kamu, kontribusi rekan yang belum dikonfirmasi, serta riwayat attestasi.
          </p>
        </div>

        {isLoggedIn && podReady && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void refresh()}
            className="btn-secondary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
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

          {/* Tab Selector */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Kategori inbox">
            {(
              [
                {
                  id: 'tasks',
                  label: 'Tugas untuk Kamu',
                  count: openTaskCount,
                  icon: ClipboardCheck,
                },
                {
                  id: 'reviews',
                  label: 'Perlu Konfirmasimu',
                  count: pendingReviewCount,
                  icon: BadgeCheck,
                },
                {
                  id: 'history',
                  label: 'Riwayat Konfirmasi',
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
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                    selected
                      ? 'bg-lavender text-primary border-primary/30'
                      : 'bg-surface text-ink-soft border-border hover:bg-surface-subtle'
                  }`}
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
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              Mengumpulkan tugas &amp; aktivitas lintas Solid Pod…
            </div>
          ) : (
            <>
              {/* Tab 1: Assigned Tasks */}
              {activeTab === 'tasks' && (
                <section className="space-y-3">
                  {!snapshot || snapshot.assignedTasks.length === 0 ? (
                    <EmptyState
                      icon={<ClipboardCheck className="w-12 h-12 text-border" />}
                      title="Tidak ada tugas yang diberikan ke kamu"
                      description="Tugas proyek yang didelegasikan oleh ketua atau rekan tim pada proyek aktifmu akan muncul otomatis di sini."
                      action={
                        <Link to="/projects" className="btn-secondary text-sm">
                          Lihat Proyek
                        </Link>
                      }
                    />
                  ) : (
                    snapshot.assignedTasks.map(({ task, project, assignerName, fulfilledContribution }) => {
                      const isDone = task.status === 'completed' || Boolean(fulfilledContribution)
                      return (
                        <article key={task.uri} className="card p-5 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {isDone ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#DDF5EF] text-[#145E55]">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {task.status === 'completed' ? 'Selesai' : 'Kontribusi tercatat'}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#FFF1C7] text-[#694A08]">
                                    <Clock className="w-3.5 h-3.5" />
                                    {task.status === 'in-progress' ? 'Sedang dikerjakan' : 'Belum dikerjakan'}
                                  </span>
                                )}
                                <span className="text-xs font-semibold text-primary">
                                  {project.title}
                                </span>
                              </div>
                              <h2 className="font-manrope font-bold text-base text-ink">
                                {task.title}
                              </h2>
                              <p className="text-xs text-muted">Dari: {assignerName}</p>
                            </div>

                            {task.dueAt && (
                              <span className="inline-flex items-center gap-1 text-xs text-muted">
                                <Calendar className="w-3.5 h-3.5" />
                                Tenggat {formatDate(task.dueAt)}
                              </span>
                            )}
                          </div>

                          <p className="text-sm text-ink-soft">{task.description}</p>

                          <div className="pt-2 border-t border-border/70 flex justify-end">
                            <Link
                              to={`/projects/detail?uri=${encodeURIComponent(project.uri)}`}
                              className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                            >
                              {isDone ? 'Lihat di Proyek' : 'Buka Proyek & Selesaikan'}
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
                      title="Tidak ada kontribusi rekan yang menunggu konfirmasimu"
                      description="Saat rekan satu proyekmu mencatat kontribusi baru, item tersebut akan tampil di sini agar kamu bisa langsung meninjau dan memberi konfirmasi."
                      action={
                        <Link to="/attest" className="btn-secondary text-sm">
                          Tinjau Lewat URI Manual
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
                              <h2 className="font-manrope font-bold text-base text-ink">
                                {c.title}
                              </h2>
                            </div>
                            <span className="text-xs text-muted">
                              {formatDateRange(c.startedAt, c.endedAt)}
                            </span>
                          </div>

                          <p className="text-sm text-ink-soft line-clamp-3">{c.description}</p>

                          <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                            <EvidenceCountBadge count={item.evidences.length} />
                            <Link
                              to={`/attest?uri=${encodeURIComponent(c.uri)}`}
                              className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              Tinjau &amp; Konfirmasi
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
                    <h2 className="font-manrope font-bold text-base text-ink">
                      Konfirmasi yang Kamu Terima ({snapshot?.receivedAttestations.length ?? 0})
                    </h2>
                    {!snapshot || snapshot.receivedAttestations.length === 0 ? (
                      <div className="card p-6 text-sm text-muted text-center">
                        Belum ada konfirmasi rekan yang ditautkan pada kontribusimu.
                      </div>
                    ) : (
                      snapshot.receivedAttestations.map(({ attestation, contribution }) => (
                        <div key={attestation.uri} className="card p-4 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <AttestationStatusBadge response={attestation.response} />
                            <span className="text-xs text-muted">
                              {formatDate(attestation.createdAt)}
                            </span>
                          </div>
                          <Link
                            to={`/contributions/detail?uri=${encodeURIComponent(contribution.uri)}`}
                            className="font-manrope font-semibold text-sm text-ink hover:text-primary block"
                          >
                            {contribution.title}
                          </Link>
                          <p className="text-xs text-ink-soft">
                            Oleh:{' '}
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
                    <h2 className="font-manrope font-bold text-base text-ink">
                      Konfirmasi yang Kamu Berikan ({snapshot?.writtenAttestations.length ?? 0})
                    </h2>
                    {!snapshot || snapshot.writtenAttestations.length === 0 ? (
                      <div className="card p-6 text-sm text-muted text-center">
                        Kamu belum memberikan konfirmasi kepada rekan tim.
                      </div>
                    ) : (
                      snapshot.writtenAttestations.map((att) => (
                        <div key={att.uri} className="card p-4 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <AttestationStatusBadge response={att.response} />
                            <span className="text-xs text-muted">{formatDate(att.createdAt)}</span>
                          </div>
                          <p className="text-sm font-medium text-ink">{att.scopeDescription}</p>
                          {att.comment && (
                            <p className="text-xs text-ink-soft italic">&ldquo;{att.comment}&rdquo;</p>
                          )}
                          <p className="text-[11px] font-mono text-muted break-all">
                            Target: {att.contributionUri}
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
