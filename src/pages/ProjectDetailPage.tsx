import { categoryLabel } from '@/lib/categoryLabels'
import { translateMessage, type UiMessage } from '@/lib/uiMessages'
import { useLanguage } from '@/contexts/LanguageContext'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  Code2,
  Copy,
  FileText,
  Globe,
  Link2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import {
  AttestationStatusBadge,
  LinkedReviewBadge,
  EvidenceCountBadge,
  VisibilityBadge,
} from '@/components/ui/StatusBadge'
import { EvidenceCard } from '@/components/ui/EvidenceCard'
import { ProjectTasksPanel } from '@/components/ui/ProjectTasksPanel'
import { EmptyState, ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useContributions } from '@/hooks/useContributions'
import {
  buildProjectJoinLink,
  contributionBelongsToProject,
  getProject,
  inviteProjectMember,
  removeProjectMember,
  setProjectVisibility,
} from '@/services/projectService'
import {
  fetchTeamContributionsForProject,
  resolveProjectTeammates,
  revokeTeammateFromProjectFeed,
  syncMyProjectTeamFeed,
  type TeammateContributionItem,
} from '@/services/projectFeedService'
import { projectToJsonLd } from '@/lib/jsonld'
import { describeSolidError, getResourceAccessSummary } from '@/lib/solid'
import { fallbackNameFromWebId, formatDateRange } from '@/lib/utils'
import type { Project, ResourceAccessSummary, Visibility } from '@/types'

export default function ProjectDetailPage() {
  const { t, locale, language } = useLanguage()
  const [searchParams] = useSearchParams()
  const uri = searchParams.get('uri') || ''
  const { session, podUrl, webId, isLoggedIn, podReady } = useSolidAuth()
  const { contributions, loading: loadingContribs, refresh: refreshContribs } = useContributions()

  const [project, setProject] = useState<Project | null>(null)
  const [accessSummary, setAccessSummary] = useState<ResourceAccessSummary | null>(null)
  const [teamContributions, setTeamContributions] = useState<TeammateContributionItem[]>([])
  const [loadingTeam, setLoadingTeam] = useState(false)
  const [syncingFeed, setSyncingFeed] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<UiMessage | null>(null)
  const [showJsonLd, setShowJsonLd] = useState(false)

  // Invite member form state
  const [memberWebId, setMemberWebId] = useState('')
  const [memberRole, setMemberRole] = useState('')
  const [inviting, setInviting] = useState(false)
  const [updatingAcl, setUpdatingAcl] = useState(false)
  const [copiedInvite, setCopiedInvite] = useState(false)

  const projectContributions = useMemo(
    () =>
      project
        ? contributions.filter((c) => contributionBelongsToProject(c.projectUri, project))
        : [],
    [project, contributions]
  )

  const loadProject = useCallback(async () => {
    if (!uri || !isLoggedIn || !podReady) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await getProject(uri, session.fetch)
      if (!res) {
        setError('Proyek tidak ditemukan di Solid Pod.')
        setProject(null)
        return
      }
      setProject(res)
      const acl = await getResourceAccessSummary(session, res.uri).catch(() => null)
      setAccessSummary(acl)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal membaca proyek dari Solid Pod.'))
    } finally {
      setLoading(false)
    }
  }, [uri, session, isLoggedIn, podReady])

  useEffect(() => {
    void loadProject()
  }, [loadProject])

  const loadTeamFeed = useCallback(
    async (activeProject: Project) => {
      if (!isLoggedIn || !podReady) return
      setLoadingTeam(true)
      try {
        const items = await fetchTeamContributionsForProject(session, activeProject)
        setTeamContributions(items)
      } catch {
        setTeamContributions([])
      } finally {
        setLoadingTeam(false)
      }
    },
    [session, isLoggedIn, podReady]
  )

  // Sync my contributions in this project to my per-project feed & fetch teammates' contributions
  useEffect(() => {
    if (!project || !podUrl || !webId || loadingContribs) return
    let active = true

    const runSyncAndFetch = async () => {
      const teammates = await resolveProjectTeammates(project, webId, session.fetch).catch(
        () => []
      )
      if (!active) return

      if (teammates.length > 0 || project.visibility === 'public') {
        setSyncingFeed(true)
        await syncMyProjectTeamFeed(
          session,
          podUrl,
          project,
          projectContributions,
          teammates.map((t) => t.webId)
        ).catch(() => {})
        if (active) setSyncingFeed(false)
      }

      if (active && teammates.length > 0) {
        await loadTeamFeed(project)
      } else if (active) {
        setTeamContributions([])
      }
    }

    void runSyncAndFetch()
    return () => {
      active = false
    }
  }, [project, podUrl, webId, loadingContribs, projectContributions, session, loadTeamFeed])

  const handleVisibilityChange = async (nextVis: Visibility) => {
    if (!project || !podUrl || !webId) return
    setUpdatingAcl(true)
    setError(null)
    setActionMessage(null)
    try {
      const updated = await setProjectVisibility(session, project, nextVis)
      setProject(updated)

      const teammates = await resolveProjectTeammates(updated, webId, session.fetch).catch(
        () => []
      )
      if (nextVis === 'public' || teammates.length > 0) {
        await syncMyProjectTeamFeed(
          session,
          podUrl,
          updated,
          projectContributions,
          teammates.map((t) => t.webId),
          { allowPublicRead: nextVis === 'public' }
        ).catch(() => {})
      }

      const acl = await getResourceAccessSummary(session, updated.uri).catch(() => null)
      setAccessSummary(acl)
      setActionMessage(
        nextVis === 'public'
          ? 'Proyek sekarang terbuka untuk bergabung via link undangan (ACL public: read aktif di Solid Pod).'
          : nextVis === 'collaborator'
            ? 'Proyek dibatasi hanya untuk kolaborator yang diundang lewat WebID (ACL public: read dicabut).'
            : 'Proyek dikembalikan ke Privat (ACL public: read dicabut).'
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memperbarui izin akses proyek di Solid Pod.'))
    } finally {
      setUpdatingAcl(false)
    }
  }

  const handleInviteMember = async (e: FormEvent) => {
    e.preventDefault()
    if (!project || !podUrl || !webId) return
    setInviting(true)
    setError(null)
    setActionMessage(null)
    try {
      const { project: updated } = await inviteProjectMember(
        session,
        project,
        memberWebId,
        memberRole || 'Anggota Tim'
      )
      setProject(updated)
      setMemberWebId('')
      setMemberRole('')

      // Immediately share my existing project contributions & feed with the newly invited teammate
      const teammates = await resolveProjectTeammates(updated, webId, session.fetch).catch(
        () => []
      )
      await syncMyProjectTeamFeed(
        session,
        podUrl,
        updated,
        projectContributions,
        teammates.map((t) => t.webId)
      ).catch(() => {})

      const acl = await getResourceAccessSummary(session, updated.uri).catch(() => null)
      setAccessSummary(acl)
      setActionMessage(
        'Anggota ditambahkan ke schema:member, diberi akses baca proyek & kontribusi proyek ini. Salin link undangan di bawah untuk dikirim ke rekanmu.'
      )
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mengundang anggota ke proyek.'))
    } finally {
      setInviting(false)
    }
  }

  const handleRemoveMember = async (webIdToRemove: string) => {
    if (!project || !podUrl) return
    setError(null)
    setActionMessage(null)
    try {
      const updated = await removeProjectMember(session, project, webIdToRemove)
      await revokeTeammateFromProjectFeed(
        session,
        podUrl,
        updated,
        projectContributions,
        webIdToRemove
      ).catch(() => {})
      setProject(updated)
      const acl = await getResourceAccessSummary(session, updated.uri).catch(() => null)
      setAccessSummary(acl)
      setActionMessage([`Akses baca ${webIdToRemove} ke proyek dan catatan tim dicabut.`, `${webIdToRemove} no longer has read access to the project and contribution feed.`])
    } catch (err) {
      setError(describeSolidError(err, 'Gagal mencabut anggota dari proyek.'))
    }
  }

  const isJoinedCopy = Boolean(project?.sharedSourceUri)
  const inviteLink = project ? buildProjectJoinLink(project.sharedSourceUri ?? project.uri) : ''
  const canShareInvite = Boolean(
    project && (project.visibility === 'public' || project.members.length > 0 || isJoinedCopy)
  )

  return (
    <AppShell>
      <div className="mb-5">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />{t("Kembali ke proyek", "Back to projects")}
        </Link>
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : loading ? (
        <div className="card p-12 text-center text-sm text-muted flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />{t("Memuat detail proyek dari Solid Pod…", "Loading project details…")}
        </div>
      ) : !project ? (
        <ErrorBanner message={error || 'URI proyek tidak valid.'} />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={() => void loadProject()} />}
          {actionMessage && (
            <div className="rounded-xl bg-success-surface border border-teal/30 px-4 py-3 text-sm text-success-ink">
              {translateMessage(actionMessage, language)}
            </div>
          )}
          <div className="record-sheet">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-primary bg-accent px-2.5 py-0.5 rounded">
                    {categoryLabel(project.category, language)}
                  </span>
                  <VisibilityBadge visibility={project.visibility} />
                  {isJoinedCopy && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold bg-info-surface text-teal px-2.5 py-0.5 rounded">
                      <Users className="w-3 h-3" />{t("Proyek bersama", "Shared project")}
                    </span>
                  )}
                  {project.status === 'Archived' && (
                    <span className="text-xs font-medium bg-surface-subtle text-muted px-2.5 py-0.5 rounded">{t("Diarsipkan", "Archived")}
                    </span>
                  )}
                </div>
                <h1 className="trace-title">
                  {project.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowJsonLd(true)}
                  className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Schema.org JSON-LD
                </button>
                <Link
                  to={`/contributions?new=1&project=${encodeURIComponent(project.thingUri)}`}
                  className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />{t("Catat kontribusi", "Record contribution")}
                </Link>
              </div>
            </div>

            <p className="text-sm text-ink-soft leading-relaxed mb-4">{project.description}</p>

            <div className="flex flex-wrap gap-5 text-xs text-muted pt-4 border-t border-border">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-primary" />{t("Peran Anda: ", "Your role: ")}<strong className="text-ink">{project.role}</strong>
              </span>
              {project.organizationName && (
                <span>{t("Organisasi: ", "Organisation: ")}<strong className="text-ink">{project.organizationName}</strong>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-primary" />
                {formatDateRange(project.startedAt, project.endedAt, locale)}
              </span>
            </div>

            {isJoinedCopy && project.sharedSourceUri && (
              <div className="mt-4 rounded-xl bg-surface-subtle p-3 text-xs text-muted">{t("Tertaut ke proyek induk (", "Linked to original project (")}<code className="text-ink">schema:sameAs</code>):{' '}
                <span className="font-mono text-ink-soft break-all">{project.sharedSourceUri}</span>
              </div>
            )}
          </div>

          {/* Access & Invite Team Members Panel */}
          <section className="card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-lg text-ink flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />{t("Anggota tim dan akses proyek", "Team members and project access")}
                </h2>
                <p className="text-xs text-muted mt-0.5">{t('Anggota dapat melihat kontribusi yang dibagikan ke proyek ini dari Solid Pod masing-masing.', 'Members can view contributions shared to this project from each teammate’s Solid Pod.')}
                </p>
              </div>
              {accessSummary && !isJoinedCopy && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded bg-surface-subtle text-ink-soft">
                  <Shield className="size-3.5 text-primary" />{t('Akses publik: ', 'Public access: ')}{accessSummary.isPublicRead ? t('Terbuka', 'Enabled') : accessSummary.isComplete ? t('Tertutup', 'Disabled') : t('Belum dapat diperiksa', 'Could not verify')}
                </span>
              )}
            </div>

            {/* Visibility / Join Mode Selector (Owner only) */}
            {!isJoinedCopy && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      value: 'private',
                      icon: Lock,
                      title: t("Privat", "Private"),
                      desc: t("Hanya Anda yang dapat mengakses proyek ini.", "Only you can access this project."),
                    },
                    {
                      value: 'collaborator',
                      icon: Users,
                      title: t("Khusus undangan", "Invite only"),
                      desc: t("Anggota yang diundang dapat bergabung dan melihat kontribusi tim.", "Invited members can join and view team contributions."),
                    },
                    {
                      value: 'public',
                      icon: Globe,
                      title: t("Terbuka lewat tautan", "Open by link"),
                      desc: t("Siapa pun yang memiliki tautan undangan dapat bergabung.", "Anyone with the invitation link can join."),
                    },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon
                  const active = project.visibility === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={updatingAcl}
                      onClick={() => void handleVisibilityChange(opt.value)}
                      className={`text-left rounded-xl border p-3.5 transition-colors disabled:opacity-60 ${
                        active
                          ? 'border-primary bg-accent/40'
                          : 'border-border hover:bg-surface-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className={`w-4 h-4 ${active ? 'text-primary' : 'text-muted'}`} />
                        <span className="text-sm font-semibold text-ink">{opt.title}</span>
                      </div>
                      <p className="text-xs text-muted leading-snug">{opt.desc}</p>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Invite Link Box */}
            {canShareInvite && (
              <div className="rounded-xl bg-accent/50 border border-primary/20 p-4 space-y-2">
                <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />{t("Tautan undangan proyek", "Project invitation link")}
                </p>
                <p className="text-xs text-ink-soft">
                  {project.visibility === 'public'
                    ? t("Siapa pun yang memiliki Solid Pod dapat bergabung lewat tautan ini. Tambahkan WebID anggota agar pekerjaannya muncul di Kontribusi rekan.", "Anyone with a Solid Pod can use this link to join. Add their WebID below to see their work under Team contributions.")
                    : t("Anggota dengan WebID yang tercantum dapat bergabung lewat tautan ini dan melihat kontribusi satu sama lain.", "Members whose WebIDs appear below can join using this link and view each other’s contributions.")}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="text-[11px] font-mono bg-surface border border-border rounded-lg px-3 py-2 flex-1 break-all">
                    {inviteLink}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(inviteLink)
                        setCopiedInvite(true)
                        setTimeout(() => setCopiedInvite(false), 2000)
                      } catch {
                        setError('Papan klip tidak tersedia. Salin tautan yang ditampilkan secara manual.')
                      }
                    }}
                    className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 shrink-0"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedInvite ? t("Tersalin", "Copied") : t("Salin tautan", "Copy link")}
                  </button>
                </div>
              </div>
            )}

            {/* Invite Specific Member by WebID (Owner only) */}
            {!isJoinedCopy && (
              <form
                onSubmit={handleInviteMember}
                className="rounded-xl border border-border p-4 space-y-3"
              >
                <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-primary" />{t("Undang anggota lewat Solid WebID", "Invite by Solid WebID")}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="url"
                    required
                    value={memberWebId}
                    onChange={(e) => setMemberWebId(e.target.value)}
                    placeholder="https://teman.solidcommunity.net/profile/card#me"
                    className="sm:col-span-2 text-xs font-mono border border-border rounded-lg px-3 py-2 bg-surface"
                  />
                  <input
                    type="text"
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value)}
                    placeholder={t("Peran, misalnya anggota atau desainer", "Role, e.g. team member or designer")}
                    className="text-xs border border-border rounded-lg px-3 py-2 bg-surface"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={inviting}
                    className="btn-secondary text-xs py-2 px-4 inline-flex items-center gap-1.5"
                  >
                    {inviting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{t("Tambah anggota dan beri akses baca", "Add member and grant read access")}
                  </button>
                </div>
              </form>
            )}

            {/* Member List */}
            {project.members.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-muted">{t("Anggota tercatat (", "Listed members (")}{project.members.length})
                </h3>
                <ul className="space-y-2">
                  {project.members.map((m) => (
                    <li
                      key={m.webId}
                      className="rounded-xl border border-border bg-surface-subtle/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">
                          {fallbackNameFromWebId(m.webId)}{' '}
                          <span className="text-xs font-normal text-primary">• {m.role}</span>
                        </p>
                        <p className="text-[11px] font-mono text-muted break-all">{m.webId}</p>
                      </div>
                      {!isJoinedCopy && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveMember(m.webId)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-danger-ink hover:underline shrink-0"
                        >
                          <UserX className="w-3.5 h-3.5" />{t("Cabut akses", "Revoke access")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Delegated Project Tasks (D1: schema:Action -> Complete -> Contribution) */}
          <ProjectTasksPanel
            project={project}
            myContributions={projectContributions}
            teamContributions={teamContributions}
            onContributionCreated={() => void refreshContribs()}
          />

          {/* My Contributions in this project */}
          <section>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-bold text-lg text-ink">{t("Kontribusi Anda (", "Your contributions (")}{projectContributions.length})
              </h2>
              {syncingFeed && (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />{t("Menyinkronkan catatan tim…", "Syncing team feed…")}
                </span>
              )}
            </div>

            {loadingContribs ? (
              <div className="card p-8 text-center text-sm text-muted">{t("Memuat kontribusi…", "Loading contributions…")}</div>
            ) : projectContributions.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-11 h-11 text-border" />}
                title={t("Belum ada kontribusi Anda di proyek ini", "You haven’t recorded a contribution in this project")}
                description={t("Catat pekerjaan yang Anda selesaikan agar dapat dilihat rekan satu proyek.", "Record work you completed so teammates can view it.")}
                action={
                  <Link
                    to={`/contributions?new=1&project=${encodeURIComponent(project.thingUri)}`}
                    className="btn-primary text-sm inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />{t("Catat kontribusi pertama", "Record your first contribution")}
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {projectContributions.map((c) => (
                  <Link
                    key={c.uri}
                    to={`/contributions/detail?uri=${encodeURIComponent(c.uri)}`}
                    className="card p-5 block hover:border-primary/40 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-1.5">
                      <h3 className="font-bold text-base text-ink">{c.title}</h3>
                      <span className="text-xs text-muted">
                        {formatDateRange(c.startedAt, c.endedAt, locale)}
                      </span>
                    </div>
                    <p className="text-sm text-ink-soft line-clamp-2 mb-3">{c.description}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <EvidenceCountBadge count={c.evidenceUris.length} />
                      <LinkedReviewBadge count={c.attestationUris.length} />
                      <VisibilityBadge visibility={c.visibility} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Teammates' Contributions in this project (Cross-Pod live read) */}
          {(project.members.length > 0 || isJoinedCopy) && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-lg text-ink flex items-center gap-2">
                    <Users className="w-5 h-5 text-teal" />{t("Kontribusi rekan (", "Team contributions (")}{teamContributions.length})
                  </h2>
                  <p className="text-xs text-muted">{t("Dibaca dari Solid Pod setiap anggota proyek.", "Loaded from each team member’s Solid Pod.")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loadingTeam}
                  onClick={() => void loadTeamFeed(project)}
                  className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingTeam ? 'animate-spin' : ''}`} />{t("Muat ulang", "Refresh")}
                </button>
              </div>

              {loadingTeam ? (
                <div className="card p-8 text-center text-sm text-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />{t("Memuat kontribusi dari Solid Pod rekan…", "Loading contributions from teammates’ Solid Pods…")}
                </div>
              ) : teamContributions.length === 0 ? (
                <div className="card p-8 text-center text-sm text-muted">{t("Rekan belum mencatat kontribusi untuk proyek ini.", "Teammates haven’t recorded contributions for this project yet.")}
                </div>
              ) : (
                <div className="space-y-4">
                  {teamContributions.map((item) => {
                    const c = item.contribution
                    const primaryAtt = item.attestations[0]
                    return (
                      <article key={c.uri} className="card p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-info-surface text-teal px-2.5 py-0.5 rounded">
                                {item.authorName}
                                {item.authorRole ? ` • ${item.authorRole}` : ''}
                              </span>
                              <span className="text-xs text-muted capitalize">{categoryLabel(c.category, language)}</span>
                            </div>
                            <h3 className="font-bold text-base text-ink">{c.title}</h3>
                          </div>
                          <span className="text-xs text-muted">
                            {formatDateRange(c.startedAt, c.endedAt, locale)}
                          </span>
                        </div>

                        <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line">
                          {c.description}
                        </p>

                        {c.outputSummary && (
                          <div className="rounded-lg bg-surface-subtle p-3 text-xs text-ink">
                            <span className="font-semibold text-muted">{t("Hasil: ", "Outcome: ")}</span>
                            {c.outputSummary}
                          </div>
                        )}

                        {item.evidences.length > 0 && (
                          <div className="space-y-2 pt-1">
                            {item.evidences.map((ev) => (
                              <EvidenceCard
                                key={ev.uri}
                                evidence={ev}
                                customFetch={session.fetch}
                                readOnly
                              />
                            ))}
                          </div>
                        )}

                        <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <EvidenceCountBadge count={item.evidences.length} />
                            <AttestationStatusBadge
                              response={primaryAtt ? primaryAtt.response : 'none'}
                              count={item.attestations.length}
                            />
                          </div>
                          <Link
                            to={`/attest?uri=${encodeURIComponent(c.uri)}`}
                            className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                          >
                            <BadgeCheck className="w-3.5 h-3.5 text-primary" />{t("Tinjau kontribusi", "Review contribution")}
                          </Link>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {project && (
        <JsonLdPreviewModal
          isOpen={showJsonLd}
          onClose={() => setShowJsonLd(false)}
          title={project.title}
          resourceUri={project.uri}
          jsonLd={projectToJsonLd(project)}
        />
      )}
    </AppShell>
  )
}
