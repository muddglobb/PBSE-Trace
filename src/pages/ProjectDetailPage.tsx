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
  const [actionMessage, setActionMessage] = useState<string | null>(null)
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
      setActionMessage(`Akses anggota ${webIdToRemove} telah dicabut dari proyek dan feed kontribusi.`)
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
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Proyek
        </Link>
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : loading ? (
        <div className="card p-12 text-center text-sm text-muted flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          Memuat detail proyek dari Solid Pod…
        </div>
      ) : !project ? (
        <ErrorBanner message={error || 'URI proyek tidak valid.'} />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={() => void loadProject()} />}
          {actionMessage && (
            <div className="rounded-xl bg-[#DDF5EF] border border-teal/30 px-4 py-3 text-sm text-[#145E55]">
              {actionMessage}
            </div>
          )}

          {/* Project Header Card */}
          <div className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary bg-lavender px-2.5 py-0.5 rounded-full">
                    {project.category}
                  </span>
                  <VisibilityBadge visibility={project.visibility} />
                  {isJoinedCopy && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold bg-sky text-teal px-2.5 py-0.5 rounded-full">
                      <Users className="w-3 h-3" />
                      Proyek Bersama (Joined)
                    </span>
                  )}
                  {project.status === 'Archived' && (
                    <span className="text-xs font-medium bg-surface-subtle text-muted px-2.5 py-0.5 rounded-full">
                      Diarsipkan
                    </span>
                  )}
                </div>
                <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">
                  {project.title}
                </h1>
              </div>

              <div className="flex items-center gap-2">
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
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Kontribusi
                </Link>
              </div>
            </div>

            <p className="text-sm text-ink-soft leading-relaxed mb-4">{project.description}</p>

            <div className="flex flex-wrap gap-5 text-xs text-muted pt-4 border-t border-border">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-primary" />
                Peran kamu: <strong className="text-ink">{project.role}</strong>
              </span>
              {project.organizationName && (
                <span>
                  Organisasi: <strong className="text-ink">{project.organizationName}</strong>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-primary" />
                {formatDateRange(project.startedAt, project.endedAt)}
              </span>
            </div>

            {isJoinedCopy && project.sharedSourceUri && (
              <div className="mt-4 rounded-xl bg-surface-subtle p-3 text-xs text-muted">
                Terhubung ke proyek induk (<code className="text-ink">schema:sameAs</code>):{' '}
                <span className="font-mono text-ink-soft break-all">{project.sharedSourceUri}</span>
              </div>
            )}
          </div>

          {/* Access & Invite Team Members Panel */}
          <section className="card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-manrope font-bold text-lg text-ink flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Anggota Tim & Akses Bergabung
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Semua anggota yang terhubung pada proyek ini dapat saling melihat kontribusi proyek melalui feed <code className="text-ink">schema:Collection</code> di Pod masing-masing.
                </p>
              </div>
              {accessSummary && !isJoinedCopy && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-surface-subtle text-ink-soft">
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  ACL Publik: {accessSummary.isPublicRead ? 'Aktif (Read)' : 'Nonaktif'}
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
                      title: 'Privat',
                      desc: 'Hanya kamu yang bisa mengakses proyek ini.',
                    },
                    {
                      value: 'collaborator',
                      icon: Users,
                      title: 'Khusus Diundang',
                      desc: 'Hanya WebID anggota yang diundang yang bisa bergabung & melihat kontribusi tim.',
                    },
                    {
                      value: 'public',
                      icon: Globe,
                      title: 'Terbuka via Link',
                      desc: 'Siapa saja yang punya link undangan bisa bergabung.',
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
                          ? 'border-primary bg-lavender/40'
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
              <div className="rounded-xl bg-lavender/50 border border-primary/20 p-4 space-y-2">
                <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  Link Undangan Bergabung ke Proyek
                </p>
                <p className="text-xs text-ink-soft">
                  {project.visibility === 'public'
                    ? 'Siapa pun yang memiliki Solid Pod dapat membuka link ini dan klik "Gabung Proyek". Tambahkan juga WebID anggota di bawah agar kontribusi mereka muncul di daftar Kontribusi Rekan Tim.'
                    : 'Anggota yang WebID-nya sudah ditambahkan di bawah dapat membuka link ini untuk bergabung dan saling melihat kontribusi.'}
                </p>
                <div className="flex items-center gap-2">
                  <code className="text-[11px] font-mono bg-surface border border-border rounded-lg px-3 py-2 flex-1 break-all">
                    {inviteLink}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(inviteLink)
                      setCopiedInvite(true)
                      setTimeout(() => setCopiedInvite(false), 2000)
                    }}
                    className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 shrink-0"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedInvite ? 'Tersalin' : 'Salin Link'}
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
                <h3 className="font-manrope font-semibold text-sm text-ink flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-primary" />
                  Undang Anggota via Solid WebID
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
                    placeholder="Peran (mis. Anggota / Desain)"
                    className="text-xs border border-border rounded-lg px-3 py-2 bg-surface"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={inviting}
                    className="btn-secondary text-xs py-2 px-4 inline-flex items-center gap-1.5"
                  >
                    {inviting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Tambah Anggota & Beri Akses Baca
                  </button>
                </div>
              </form>
            )}

            {/* Member List */}
            {project.members.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Rekan Tim Tercatat ({project.members.length})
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
                          className="inline-flex items-center gap-1 text-xs font-semibold text-coral hover:underline shrink-0"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          Cabut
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
              <h2 className="font-manrope font-bold text-lg text-ink">
                Kontribusi Kamu dalam Proyek Ini ({projectContributions.length})
              </h2>
              {syncingFeed && (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  Menyinkronkan ke rekan tim…
                </span>
              )}
            </div>

            {loadingContribs ? (
              <div className="card p-8 text-center text-sm text-muted">Memuat kontribusi…</div>
            ) : projectContributions.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-11 h-11 text-border" />}
                title="Belum ada kontribusi kamu di proyek ini"
                description="Catat pekerjaan spesifik yang kamu lakukan agar rekam jejak kontribusimu terdokumentasi dan dapat dilihat rekan satu proyek."
                action={
                  <Link
                    to={`/contributions?new=1&project=${encodeURIComponent(project.thingUri)}`}
                    className="btn-primary text-sm inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Catat Kontribusi Pertama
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
                      <h3 className="font-manrope font-bold text-base text-ink">{c.title}</h3>
                      <span className="text-xs text-muted">
                        {formatDateRange(c.startedAt, c.endedAt)}
                      </span>
                    </div>
                    <p className="text-sm text-ink-soft line-clamp-2 mb-3">{c.description}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <EvidenceCountBadge count={c.evidenceUris.length} />
                      <AttestationStatusBadge
                        response={c.attestationUris.length > 0 ? 'confirmed' : 'none'}
                        count={c.attestationUris.length}
                      />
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
                  <h2 className="font-manrope font-bold text-lg text-ink flex items-center gap-2">
                    <Users className="w-5 h-5 text-teal" />
                    Kontribusi Rekan Tim ({teamContributions.length})
                  </h2>
                  <p className="text-xs text-muted">
                    Dibaca langsung dari Solid Pod masing-masing anggota tim pada proyek ini.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loadingTeam}
                  onClick={() => void loadTeamFeed(project)}
                  className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingTeam ? 'animate-spin' : ''}`} />
                  Muat Ulang
                </button>
              </div>

              {loadingTeam ? (
                <div className="card p-8 text-center text-sm text-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Membaca kontribusi dari Solid Pod rekan tim…
                </div>
              ) : teamContributions.length === 0 ? (
                <div className="card p-8 text-center text-sm text-muted">
                  Belum ada kontribusi yang dicatat oleh rekan tim pada proyek ini.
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
                              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-sky text-teal px-2.5 py-0.5 rounded-full">
                                {item.authorName}
                                {item.authorRole ? ` • ${item.authorRole}` : ''}
                              </span>
                              <span className="text-xs text-muted capitalize">{c.category}</span>
                            </div>
                            <h3 className="font-manrope font-bold text-base text-ink">{c.title}</h3>
                          </div>
                          <span className="text-xs text-muted">
                            {formatDateRange(c.startedAt, c.endedAt)}
                          </span>
                        </div>

                        <p className="text-sm text-ink-soft leading-relaxed whitespace-pre-line">
                          {c.description}
                        </p>

                        {c.outputSummary && (
                          <div className="rounded-lg bg-surface-subtle p-3 text-xs text-ink">
                            <span className="font-semibold text-muted">Output: </span>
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
                            <BadgeCheck className="w-3.5 h-3.5 text-primary" />
                            Tinjau &amp; Konfirmasi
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
