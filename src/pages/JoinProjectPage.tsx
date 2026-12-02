import { categoryLabel } from '@/lib/categoryLabels'
import { useLanguage } from '@/contexts/LanguageContext'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FolderOpen,
  Loader2,
  Search,
  UserPlus,
  Users,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import {
  getCanonicalProjectUri,
  getProject,
  joinSharedProject,
  listProjects,
} from '@/services/projectService'
import { describeSolidError, fetchWebIdProfile } from '@/lib/solid'
import { fallbackNameFromWebId, formatDateRange, unwrapResourceUri } from '@/lib/utils'
import type { Project } from '@/types'

/**
 * Shared Project Join Screen (/projects/join?uri=<encodedOwnerProjectUri>)
 *
 * Allows another Solid user to inspect a shared schema:Project hosted on the
 * project owner's Pod and save a linked membership record (schema:sameAs)
 * inside their own Solid Pod.
 */
export default function JoinProjectPage() {
  const { t, locale, language } = useLanguage()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, podUrl, webId, isLoggedIn, podReady } = useSolidAuth()

  const initialUri = unwrapResourceUri(searchParams.get('uri') || '')
  const [uriInput, setUriInput] = useState(initialUri)
  const [sourceProject, setSourceProject] = useState<Project | null>(null)
  const [ownerName, setOwnerName] = useState<string>('')
  const [alreadyJoinedProject, setAlreadyJoinedProject] = useState<Project | null>(null)

  const [myRole, setMyRole] = useState('')
  const [loading, setLoading] = useState(false)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadSourceProject = useCallback(
    async (targetUrl: string) => {
      const resolvedUrl = unwrapResourceUri(targetUrl)
      if (!resolvedUrl || !isLoggedIn || !podUrl || !podReady) return
      setLoading(true)
      setError(null)
      setAlreadyJoinedProject(null)
      try {
        const proj = await getProject(resolvedUrl, session.fetch)
        if (!proj) {
          setSourceProject(null)
          setError('Resource proyek tidak valid atau tidak menggunakan schema:Project.')
          return
        }
        setSourceProject(proj)

        const [ownerProfile, myProjects] = await Promise.all([
          proj.ownerWebId
            ? fetchWebIdProfile(proj.ownerWebId, session.fetch).catch(() => null)
            : Promise.resolve(null),
          listProjects(session, podUrl).catch(() => []),
        ])

        setOwnerName(ownerProfile?.name || fallbackNameFromWebId(proj.ownerWebId))

        const canonical = getCanonicalProjectUri(proj)
        const match = myProjects.find(
          (p) => p.thingUri === canonical || p.sharedSourceUri === canonical
        )
        setAlreadyJoinedProject(match ?? null)

        // Pre-fill role if owner already listed this user in schema:member
        const invitedEntry = proj.members.find((m) => m.webId === webId)
        setMyRole(invitedEntry?.role || '')
      } catch (err) {
        setSourceProject(null)
        setError(
          describeSolidError(
            err,
            'Tidak dapat membaca proyek ini. Minta pemilik proyek mengundang WebID kamu atau membuka akses link undangan proyek.'
          )
        )
      } finally {
        setLoading(false)
      }
    },
    [session, podUrl, webId, isLoggedIn, podReady]
  )

  useEffect(() => {
    if (initialUri && isLoggedIn && podReady) {
      void loadSourceProject(initialUri)
    }
  }, [initialUri, isLoggedIn, podReady, loadSourceProject])

  const handleLookup = (e: FormEvent) => {
    e.preventDefault()
    const resolved = unwrapResourceUri(uriInput)
    if (!resolved) return
    setUriInput(resolved)
    setSearchParams({ uri: resolved }, { replace: true })
    void loadSourceProject(resolved)
  }

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault()
    if (!sourceProject || !podUrl) return
    setJoining(true)
    setError(null)
    try {
      const joined = await joinSharedProject(session, podUrl, sourceProject, myRole || 'Anggota Tim')
      navigate(`/projects/detail?uri=${encodeURIComponent(joined.uri)}`)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal bergabung ke proyek di Solid Pod kamu.'))
    } finally {
      setJoining(false)
    }
  }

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

      <div className="max-w-2xl space-y-6">
        <div className="trace-page-heading">
          <h1 className="trace-title">{t("Gabung ke proyek", "Join a shared project")}
          </h1>
          <p className="text-muted text-sm mt-1">{t('Tempel tautan undangan atau URI proyek dari rekan. TRACE menautkan salinan di Pod Anda ke proyek yang sama.', 'Paste an invitation link or a project URI from your teammate. TRACE links the copy in your Pod to the original project.')}
          </p>
        </div>

        {!isLoggedIn || !podReady ? (
          <PodConnectPrompt
            title={t("Hubungkan Solid Pod untuk bergabung", "Connect your Solid Pod to join the project")}
            description={t("Anda akan kembali ke undangan ini setelah menghubungkan Pod.", "You’ll return to this invitation after you connect.")}
          />
        ) : (
          <div className="space-y-5">
            {/* URI Lookup Form */}
            <form onSubmit={handleLookup} className="card p-5 space-y-3">
              <label htmlFor="join-proj-uri" className="block text-xs font-semibold text-ink">{t("Tautan undangan atau URI proyek (", "Invitation link or project URI (")}<code className="text-xs">.ttl</code>)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="join-proj-uri"
                  type="url"
                  required
                  value={uriInput}
                  onChange={(e) => setUriInput(e.target.value)}
                  placeholder="https://ketua.solidcommunity.net/trace/projects/....ttl"
                  className="flex-1 text-xs font-mono border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary text-xs py-2.5 px-4 inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}{t("Muat proyek", "Load project")}
                </button>
              </div>
            </form>

            {error && <ErrorBanner message={error} />}

            {sourceProject && (
              <div className="card p-6 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-lavender text-primary flex items-center justify-center shrink-0">
                    <FolderOpen className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {categoryLabel(sourceProject.category, language)}
                    </span>
                    <h2 className="font-bold text-xl text-ink">
                      {sourceProject.title}
                    </h2>
                    <p className="text-xs text-muted mt-0.5">{t("Pemilik: ", "Owner: ")}<strong className="text-ink">{ownerName}</strong>
                      {sourceProject.organizationName ? ` • ${sourceProject.organizationName}` : ''}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-ink-soft leading-relaxed">{sourceProject.description}</p>

                <div className="flex flex-wrap gap-4 text-xs text-muted pt-3 border-t border-border">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    {formatDateRange(sourceProject.startedAt, sourceProject.endedAt, locale)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    {sourceProject.members.length + 1}{' '}{t('anggota tercatat', sourceProject.members.length === 0 ? 'listed member' : 'listed members')}
                  </span>
                </div>

                {alreadyJoinedProject ? (
                  <div className="rounded-xl bg-[#DDF5EF] border border-teal/30 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#145E55]">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />{t("Anda sudah bergabung dengan proyek ini (", "You’ve already joined this project (")}{alreadyJoinedProject.role}).
                    </div>
                    <Link
                      to={`/projects/detail?uri=${encodeURIComponent(alreadyJoinedProject.uri)}`}
                      className="btn-primary text-xs py-2 px-4"
                    >{t("Buka proyek", "Open project")}
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleJoin} className="space-y-4 pt-3 border-t border-border">
                    <div>
                      <label htmlFor="join-role" className="block text-xs font-semibold text-ink mb-1.5">{t("Peran Anda (wajib)", "Your role in this project (required)")}
                      </label>
                      <input
                        id="join-role"
                        type="text"
                        required
                        value={myRole}
                        onChange={(e) => setMyRole(e.target.value)}
                        placeholder={t("Contoh: Pengembang backend, dokumentasi, peneliti", "Example: Backend developer, documentation lead, researcher")}
                        className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>

                    <p className="text-xs text-muted">{t("Kontribusi Anda tersimpan di ", "Your contributions are stored in ")}<strong>{t("Solid Pod Anda", "your own Solid Pod")}</strong>{t(" dan ditautkan ke proyek ini melalui ", " and linked to this project through ")}<code className="text-ink">schema:sameAs</code>.
                    </p>

                    <button
                      type="submit"
                      disabled={joining}
                      className="btn-primary w-full text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {joining ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                      {joining ? t("Menyimpan ke Pod Anda…", "Saving to your Pod…") : t("Gabung ke proyek", "Join project")}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  )
}
