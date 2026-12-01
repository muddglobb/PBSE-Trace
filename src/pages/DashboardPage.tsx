import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  FolderOpen,
  Loader2,
  Paperclip,
  Plus,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import {
  AttestationStatusBadge,
  EvidenceCountBadge,
  VisibilityBadge,
} from '@/components/ui/StatusBadge'
import { ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useProjects } from '@/hooks/useProjects'
import { useContributions } from '@/hooks/useContributions'
import { fallbackNameFromWebId, formatDateRange } from '@/lib/utils'

export default function DashboardPage() {
  const { isLoggedIn, podReady, profileName, webId } = useSolidAuth()
  const { projects, loading: loadingProjects, error: projError, refresh: refreshProjects } = useProjects()
  const {
    contributions,
    loading: loadingContribs,
    error: contribError,
    refresh: refreshContribs,
  } = useContributions()

  const displayName = profileName || fallbackNameFromWebId(webId)
  const activeProjects = projects.filter((p) => p.status === 'Active')
  const projectMap = new Map(projects.map((p) => [p.thingUri, p]))

  const withEvidenceCount = contributions.filter((c) => c.evidenceUris.length > 0).length
  const withAttestationCount = contributions.filter((c) => c.attestationUris.length > 0).length
  const recentContributions = contributions.slice(0, 5)
  const isLoadingData = loadingProjects || loadingContribs

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">
            {isLoggedIn ? `Halo, ${displayName}` : 'Selamat datang di TRACE'}
          </h1>
          <p className="text-muted text-sm mt-1">
            Catat kontribusi nyatamu, simpan buktinya di Solid Pod, dan bagikan secara selektif.
          </p>
        </div>
        {isLoggedIn && podReady && (
          <Link
            to="/contributions?new=1"
            className="btn-primary inline-flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Catat Kontribusi
          </Link>
        )}
      </div>

      {!isLoggedIn || !podReady ? (
        <PodConnectPrompt />
      ) : (
        <div className="space-y-6">
          {(projError || contribError) && (
            <ErrorBanner
              message={projError || contribError || 'Gagal memuat data dari Pod.'}
              onRetry={() => {
                void refreshProjects()
                void refreshContribs()
              }}
            />
          )}

          {/* Summary Stat Cards (No vanity scores) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link to="/projects" className="card p-5 flex items-center gap-4 hover:border-primary/40 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-lavender text-primary flex items-center justify-center shrink-0">
                <FolderOpen className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-manrope font-extrabold text-ink">
                  {isLoadingData ? '…' : activeProjects.length}
                </p>
                <p className="text-muted text-sm">Proyek Aktif</p>
              </div>
            </Link>

            <Link to="/contributions" className="card p-5 flex items-center gap-4 hover:border-primary/40 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-sky text-teal flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-manrope font-extrabold text-ink">
                  {isLoadingData ? '…' : contributions.length}
                </p>
                <p className="text-muted text-sm">
                  Kontribusi ({withEvidenceCount} dengan bukti)
                </p>
              </div>
            </Link>

            <Link to="/contributions" className="card p-5 flex items-center gap-4 hover:border-primary/40 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-[#DDF5EF] text-[#145E55] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-manrope font-extrabold text-ink">
                  {isLoadingData ? '…' : withAttestationCount}
                </p>
                <p className="text-muted text-sm">Memiliki Konfirmasi Rekan</p>
              </div>
            </Link>
          </div>

          {/* Recent Contributions */}
          <section className="card p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-manrope font-bold text-lg text-ink">Kontribusi Terbaru</h2>
                <p className="text-xs text-muted">
                  Tersimpan sebagai <code className="text-ink">schema:CreativeWork</code> di Solid Pod kamu.
                </p>
              </div>
              {contributions.length > 0 && (
                <Link
                  to="/contributions"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  Lihat semua
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {isLoadingData ? (
              <div className="py-10 text-center text-muted text-sm flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                Memuat data dari Solid Pod…
              </div>
            ) : recentContributions.length === 0 ? (
              <div className="py-10 text-center">
                <FileText className="w-11 h-11 text-border mx-auto mb-3" />
                <h3 className="font-manrope font-semibold text-ink-soft text-base mb-1">
                  Belum ada catatan kontribusi
                </h3>
                <p className="text-muted text-sm max-w-md mx-auto mb-5">
                  Mulai dari membuat proyek pertamamu, lalu catat pekerjaan konkret yang kamu kerjakan beserta buktinya.
                </p>
                <div className="flex flex-wrap gap-3 justify-center">
                  <Link to="/projects?new=1" className="btn-secondary text-sm py-2 px-4">
                    Buat Proyek
                  </Link>
                  <Link to="/contributions?new=1" className="btn-primary text-sm py-2 px-4">
                    Catat Kontribusi
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentContributions.map((c) => {
                  const project = projectMap.get(c.projectUri)
                  return (
                    <Link
                      key={c.uri}
                      to={`/contributions/detail?uri=${encodeURIComponent(c.uri)}`}
                      className="block py-4 first:pt-0 last:pb-0 hover:bg-surface-subtle/60 -mx-3 px-3 rounded-xl transition-colors"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                        <h3 className="font-manrope font-semibold text-base text-ink">
                          {c.title}
                        </h3>
                        <span className="text-xs text-muted">
                          {formatDateRange(c.startedAt, c.endedAt)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-primary mb-1.5">
                        {project ? project.title : 'Proyek'} • {c.category}
                      </p>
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
                  )
                })}
              </div>
            )}
          </section>

          {/* Helpful Next Step Prompt */}
          {contributions.some((c) => c.evidenceUris.length === 0) && (
            <div className="rounded-xl bg-lavender/60 border border-primary/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Paperclip className="w-5 h-5 text-primary shrink-0" />
                <p className="text-sm text-ink">
                  Ada kontribusi yang belum dilampiri bukti. Tambahkan link atau file agar catatanmu lebih kuat.
                </p>
              </div>
              <Link to="/contributions" className="text-xs font-semibold text-primary hover:underline">
                Lengkapi sekarang →
              </Link>
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
