import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Code2,
  FileText,
  Loader2,
  Plus,
  UserCheck,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import {
  AttestationStatusBadge,
  EvidenceCountBadge,
  VisibilityBadge,
} from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { JsonLdPreviewModal } from '@/components/ui/JsonLdPreviewModal'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useContributions } from '@/hooks/useContributions'
import { getProject } from '@/services/projectService'
import { projectToJsonLd } from '@/lib/jsonld'
import { describeSolidError } from '@/lib/solid'
import { formatDateRange } from '@/lib/utils'
import type { Project } from '@/types'

export default function ProjectDetailPage() {
  const [searchParams] = useSearchParams()
  const uri = searchParams.get('uri') || ''
  const { session, isLoggedIn, podReady } = useSolidAuth()
  const { contributions, loading: loadingContribs } = useContributions()

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showJsonLd, setShowJsonLd] = useState(false)

  useEffect(() => {
    if (!uri || !isLoggedIn || !podReady) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError(null)
    getProject(uri, session.fetch)
      .then((res) => {
        if (!active) return
        if (!res) setError('Proyek tidak ditemukan di Solid Pod.')
        setProject(res)
      })
      .catch((err) => {
        if (active) setError(describeSolidError(err, 'Gagal membaca proyek dari Solid Pod.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [uri, session, isLoggedIn, podReady])

  const projectContributions = project
    ? contributions.filter((c) => c.projectUri === project.thingUri)
    : []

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
      ) : error || !project ? (
        <ErrorBanner message={error || 'URI proyek tidak valid.'} />
      ) : (
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary bg-lavender px-2.5 py-0.5 rounded-full">
                    {project.category}
                  </span>
                  <VisibilityBadge visibility={project.visibility} />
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
                Peran: <strong className="text-ink">{project.role}</strong>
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
          </div>

          <section>
            <h2 className="font-manrope font-bold text-lg text-ink mb-3">
              Kontribusi dalam Proyek Ini ({projectContributions.length})
            </h2>

            {loadingContribs ? (
              <div className="card p-8 text-center text-sm text-muted">Memuat kontribusi…</div>
            ) : projectContributions.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-11 h-11 text-border" />}
                title="Belum ada kontribusi di proyek ini"
                description="Catat pekerjaan spesifik yang kamu lakukan agar rekam jejak kontribusimu terdokumentasi."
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
