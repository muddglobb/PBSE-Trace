import { Link } from 'react-router-dom'
import { ArrowRight, FileText, Loader2, Paperclip, Plus } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { EvidenceCountBadge, LinkedReviewBadge, VisibilityBadge } from '@/components/ui/StatusBadge'
import { ErrorBanner, PodConnectPrompt } from '@/components/ui/PodConnectPrompt'
import { useLanguage } from '@/contexts/LanguageContext'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useProjects } from '@/hooks/useProjects'
import { useContributions } from '@/hooks/useContributions'
import { categoryLabel } from '@/lib/categoryLabels'
import { fallbackNameFromWebId, formatDateRange } from '@/lib/utils'

export default function DashboardPage() {
  const { t, language, locale } = useLanguage()
  const { isLoggedIn, podReady, profileName, webId } = useSolidAuth()
  const { projects, loading: loadingProjects, error: projectError, refresh: refreshProjects } = useProjects()
  const { contributions, loading: loadingContributions, error: contributionError, refresh: refreshContributions } = useContributions()
  const ready = isLoggedIn && podReady
  const loading = loadingProjects || loadingContributions
  const error = projectError || contributionError
  const displayName = profileName || fallbackNameFromWebId(webId)
  const projectTitles = new Map(projects.map((project) => [project.thingUri, project.title]))
  const withoutEvidence = contributions.filter((item) => item.evidenceUris.length === 0)
  const stats = [
    { to: '/projects', label: t('Proyek aktif', 'Active projects'), value: projects.filter((item) => item.status === 'Active').length },
    { to: '/contributions', label: t('Kontribusi tercatat', 'Recorded contributions'), value: contributions.length },
    { to: '/contributions', label: t('Kontribusi dengan bukti', 'Contributions with evidence'), value: contributions.length - withoutEvidence.length },
    { to: '/contributions', label: t('Kontribusi dengan konfirmasi tertaut', 'Contributions with linked reviews'), value: contributions.filter((item) => item.attestationUris.length > 0).length },
  ]

  return (
    <AppShell>
      <header className="trace-page-heading">
        <h1 className="trace-title">{t('Ringkasan', 'Overview')}</h1>
        <p className="text-muted">{ready ? displayName : t('Hubungkan Solid Pod untuk membuka catatan Anda.', 'Connect your Solid Pod to access your records.')}</p>
        {ready && <Link to="/contributions?new=1" className="btn-primary mt-4 inline-flex items-center gap-2 text-sm md:hidden">
          <Plus size={17} aria-hidden="true" /> {t('Catat kontribusi', 'Record contribution')}
        </Link>}
      </header>

      {!ready ? <PodConnectPrompt /> : (
        <div className="grid gap-8">
          {error && <ErrorBanner message={error} onRetry={() => {
            void refreshProjects()
            void refreshContributions()
          }} />}

          <div className="overview-metrics">
            {stats.map(({ to, label, value }) => (
              <Link key={label} to={to}>
                <span>{label}</span>
                <strong>{loading || error ? '—' : new Intl.NumberFormat(locale).format(value)}</strong>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>

          <section className="overview-activity" aria-labelledby="recent-title">
            <header>
              <h2 id="recent-title">{t('Kontribusi terbaru', 'Recent contributions')}</h2>
              {contributions.length > 0 && <Link to="/contributions">{t('Lihat semua', 'View all')} <ArrowRight size={16} aria-hidden="true" /></Link>}
            </header>
            {loading ? (
              <p className="flex items-center gap-2 py-7 text-sm text-muted" role="status"><Loader2 size={17} className="animate-spin" aria-hidden="true" />{t('Memuat catatan…', 'Loading records…')}</p>
            ) : contributions.length === 0 ? (
              !error && <div className="overview-empty">
                <FileText size={22} aria-hidden="true" />
                <div>
                  <h3>{t('Belum ada kontribusi', 'No contributions yet')}</h3>
                  <p>{projects.length > 0
                    ? t('Pilih proyek dan catat pekerjaan yang sudah Anda lakukan.', 'Choose a project and record the work you completed.')
                    : t('Buat proyek untuk mengelompokkan kontribusi dan bukti Anda.', 'Create a project to organise contributions and evidence.')}</p>
                </div>
                <Link className="btn-primary" to={projects.length > 0 ? '/contributions?new=1' : '/projects?new=1'}>
                  {projects.length > 0 ? t('Catat kontribusi', 'Record contribution') : t('Buat proyek', 'Create project')}
                </Link>
              </div>
            ) : (
              <ul>
                {contributions.slice(0, 5).map((item) => (
                  <li key={item.uri}>
                    <Link className="overview-entry" to={`/contributions/detail?uri=${encodeURIComponent(item.uri)}`}>
                      <div className="min-w-0">
                        <p className="text-sm text-muted">{projectTitles.get(item.projectUri) ?? t('Proyek', 'Project')} · {categoryLabel(item.category, language)}</p>
                        <h3 className="break-words">{item.title}</h3>
                        <p className="text-sm text-ink-soft line-clamp-2">{item.description}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <EvidenceCountBadge count={item.evidenceUris.length} />
                          <LinkedReviewBadge count={item.attestationUris.length} />
                          <VisibilityBadge visibility={item.visibility} />
                        </div>
                      </div>
                      <span className="text-xs text-muted">{formatDateRange(item.startedAt, item.endedAt, locale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {withoutEvidence.length > 0 && (
            <Link className="overview-evidence" to={`/contributions/detail?uri=${encodeURIComponent(withoutEvidence[0].uri)}`}>
              <Paperclip size={20} aria-hidden="true" />
              <span>{t('Tambahkan bukti untuk', 'Add evidence for')} <strong>{withoutEvidence[0].title}</strong></span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </AppShell>
  )
}
