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
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Proyek
        </Link>
      </div>

      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">
            Gabung ke Proyek Bersama
          </h1>
          <p className="text-muted text-sm mt-1">
            Tempel tautan/URI proyek dari rekan tim. TRACE akan menautkannya ke Solid Pod kamu menggunakan{' '}
            <code className="text-ink">schema:sameAs</code> agar seluruh kontribusi tim mengacu ke proyek yang sama.
          </p>
        </div>

        {!isLoggedIn || !podReady ? (
          <PodConnectPrompt
            title="Hubungkan Solid Pod kamu untuk bergabung ke proyek"
            description="Setelah masuk dengan Solid Pod milikmu, kamu akan otomatis kembali ke halaman undangan proyek ini."
          />
        ) : (
          <div className="space-y-5">
            {/* URI Lookup Form */}
            <form onSubmit={handleLookup} className="card p-5 space-y-3">
              <label htmlFor="join-proj-uri" className="block text-xs font-semibold text-ink">
                Link Undangan atau URI Resource Proyek (<code className="text-xs">.ttl</code>)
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
                  )}
                  Muat Proyek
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
                      {sourceProject.category}
                    </span>
                    <h2 className="font-manrope font-bold text-xl text-ink">
                      {sourceProject.title}
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                      Pemilik: <strong className="text-ink">{ownerName}</strong>
                      {sourceProject.organizationName ? ` • ${sourceProject.organizationName}` : ''}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-ink-soft leading-relaxed">{sourceProject.description}</p>

                <div className="flex flex-wrap gap-4 text-xs text-muted pt-3 border-t border-border">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    {formatDateRange(sourceProject.startedAt, sourceProject.endedAt)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    {sourceProject.members.length + 1} anggota tercatat
                  </span>
                </div>

                {alreadyJoinedProject ? (
                  <div className="rounded-xl bg-[#DDF5EF] border border-teal/30 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#145E55]">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      Kamu sudah tergabung di proyek ini ({alreadyJoinedProject.role}).
                    </div>
                    <Link
                      to={`/projects/detail?uri=${encodeURIComponent(alreadyJoinedProject.uri)}`}
                      className="btn-primary text-xs py-2 px-4"
                    >
                      Buka Proyek →
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleJoin} className="space-y-4 pt-3 border-t border-border">
                    <div>
                      <label htmlFor="join-role" className="block text-xs font-semibold text-ink mb-1.5">
                        Peran kamu di proyek ini (wajib)
                      </label>
                      <input
                        id="join-role"
                        type="text"
                        required
                        value={myRole}
                        onChange={(e) => setMyRole(e.target.value)}
                        placeholder="Contoh: Backend Developer / Divisi Dokumentasi / Peneliti"
                        className="w-full text-sm border border-border rounded-xl px-3.5 py-2.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>

                    <p className="text-xs text-muted">
                      Kontribusi yang kamu catat nanti tetap tersimpan di <strong>Solid Pod milikmu sendiri</strong> dan terhubung ke proyek ini melalui <code className="text-ink">schema:sameAs</code>.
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
                      {joining ? 'Menyimpan ke Pod kamu…' : 'Gabung Proyek Ini'}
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
