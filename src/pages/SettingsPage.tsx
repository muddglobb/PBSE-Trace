import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FolderTree,
  Loader2,
  Plug,
  RefreshCw,
  Settings,
  Unplug,
  XCircle,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBanner, POST_LOGIN_PATH_KEY } from '@/components/ui/PodConnectPrompt'
import { DEFAULT_SOLID_IDP, useSolidAuth } from '@/hooks/useSolidAuth'
import { getTraceContainerUrl } from '@/lib/solid'
import { exportAllToJsonLd } from '@/lib/jsonld'
import { listProjects } from '@/services/projectService'
import { listContributions } from '@/services/contributionService'
import { listAllPodEvidences } from '@/services/evidenceService'
import { listPortfolios } from '@/services/portfolioService'

const IDP_PRESETS = [
  { label: 'solidcommunity.net', url: 'https://solidcommunity.net' },
  { label: 'solidweb.org', url: 'https://solidweb.org' },
  { label: 'inrupt.net', url: 'https://login.inrupt.com' },
  { label: 'Local CSS (:3000)', url: 'http://localhost:3000' },
]

export default function SettingsPage() {
  const navigate = useNavigate()
  const {
    session,
    isLoggedIn,
    webId,
    podUrl,
    availablePodUrls,
    profileName,
    isLoading,
    isInitializingPod,
    podReady,
    authError,
    login,
    logout,
    retryPodInit,
    selectPodUrl,
  } = useSolidAuth()

  useEffect(() => {
    if (isLoggedIn && podReady) {
      const returnTo = window.sessionStorage.getItem(POST_LOGIN_PATH_KEY)
      if (returnTo && returnTo.startsWith('/') && returnTo !== '/settings') {
        window.sessionStorage.removeItem(POST_LOGIN_PATH_KEY)
        navigate(returnTo, { replace: true })
      }
    }
  }, [isLoggedIn, podReady, navigate])

  const [idp, setIdp] = useState(DEFAULT_SOLID_IDP)
  const [connecting, setConnecting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const handleConnect = async () => {
    setConnecting(true)
    try {
      await login(idp)
    } catch {
      // authError already set in context
    } finally {
      setConnecting(false)
    }
  }

  const handleExportJsonLd = async () => {
    if (!webId || !podUrl) return
    setExporting(true)
    setExportError(null)
    try {
      const [projects, contributions, evidences, portfolios] = await Promise.all([
        listProjects(session, podUrl),
        listContributions(session, podUrl),
        listAllPodEvidences(session, podUrl).catch(() => []),
        listPortfolios(session, podUrl).catch(() => []),
      ])
      const payload = exportAllToJsonLd({
        webId,
        profileName,
        projects,
        contributions,
        evidences,
        portfolios,
      })
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/ld+json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `trace-export-${new Date().toISOString().slice(0, 10)}.jsonld`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setExportError('Gagal mengekspor data dari Solid Pod.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppShell>
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Settings className="w-7 h-7 text-primary" />
          <div>
            <h1 className="font-manrope font-bold text-2xl sm:text-3xl text-ink">
              Pengaturan & Solid Pod
            </h1>
            <p className="text-muted text-sm mt-0.5">
              Kelola koneksi Solid Identity Provider, ruang data <code className="text-ink">/trace/</code>, dan ekspor JSON-LD Schema.org.
            </p>
          </div>
        </div>

        {authError && <ErrorBanner message={authError} onRetry={() => void retryPodInit()} />}
        {exportError && <ErrorBanner message={exportError} />}

        {/* Pod Connection Card */}
        <section className="card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-manrope font-semibold text-ink text-lg">Koneksi Solid Pod</h2>
            {isLoading || isInitializingPod ? (
              <span className="inline-flex items-center gap-1.5 text-xs bg-surface-subtle text-muted px-2.5 py-1 rounded-full">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {isInitializingPod ? 'Menyiapkan /trace/…' : 'Memuat…'}
              </span>
            ) : isLoggedIn && podReady ? (
              <span className="inline-flex items-center gap-1 text-xs bg-[#DDF5EF] text-[#145E55] font-semibold px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Terhubung & Siap
              </span>
            ) : isLoggedIn ? (
              <span className="inline-flex items-center gap-1 text-xs bg-[#FFF1C7] text-[#694A08] font-semibold px-2.5 py-1 rounded-full">
                Terhubung (Perlu Inisialisasi)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs bg-[#FDECEA] text-coral font-semibold px-2.5 py-1 rounded-full">
                <XCircle className="w-3.5 h-3.5" />
                Belum terhubung
              </span>
            )}
          </div>

          {isLoggedIn && webId ? (
            <div className="space-y-4">
              {profileName && (
                <div>
                  <span className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1">
                    Nama Profil WebID
                  </span>
                  <p className="text-sm font-semibold text-ink">{profileName}</p>
                </div>
              )}

              <div>
                <span className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1">
                  WebID
                </span>
                <p className="text-xs text-ink-soft bg-surface-subtle px-3.5 py-2.5 rounded-lg break-all font-mono">
                  {webId}
                </p>
              </div>

              {availablePodUrls.length > 1 ? (
                <div>
                  <label
                    htmlFor="pod-select"
                    className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1"
                  >
                    Pilih Solid Pod Root (pim:storage)
                  </label>
                  <select
                    id="pod-select"
                    value={podUrl || ''}
                    onChange={(e) => void selectPodUrl(e.target.value)}
                    className="w-full text-xs font-mono border border-border rounded-lg px-3.5 py-2.5 bg-surface"
                  >
                    {availablePodUrls.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                podUrl && (
                  <div>
                    <span className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1">
                      Lokasi Container TRACE di Pod
                    </span>
                    <a
                      href={getTraceContainerUrl(podUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary bg-lavender/40 px-3.5 py-2.5 rounded-lg break-all font-mono flex items-center justify-between gap-2 hover:underline"
                    >
                      <span>{getTraceContainerUrl(podUrl)}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                )
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {!podReady && (
                  <button
                    type="button"
                    onClick={() => void retryPodInit()}
                    className="btn-primary text-xs py-2.5 px-4 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Inisialisasi Ulang /trace/
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-coral border border-coral/30 bg-[#FDECEA] hover:bg-coral hover:text-white px-4 py-2.5 rounded-lg transition-colors"
                >
                  <Unplug className="w-4 h-4" />
                  Putuskan Koneksi
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">
                TRACE menyimpan catatan kontribusimu di Solid Pod yang kamu pilih. Kamu tetap menjadi pemilik data dan dapat mencabut akses kapan saja.
              </p>

              <div>
                <label
                  htmlFor="idp-input"
                  className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1.5"
                >
                  Identity Provider (Solid Pod URL)
                </label>
                <input
                  id="idp-input"
                  type="url"
                  value={idp}
                  onChange={(e) => setIdp(e.target.value)}
                  placeholder="https://solidcommunity.net"
                  className="w-full text-sm text-ink border border-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 bg-surface"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {IDP_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setIdp(preset.url)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        idp === preset.url
                          ? 'bg-lavender text-primary border-primary/30 font-semibold'
                          : 'bg-surface-subtle text-muted border-border hover:text-ink'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleConnect()}
                disabled={connecting || isLoading}
                className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-60"
              >
                {connecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plug className="w-4 h-4" />
                )}
                {connecting ? 'Mengarahkan ke Provider…' : 'Hubungkan Solid Pod'}
              </button>
            </div>
          )}
        </section>

        {/* Pod Storage Structure & Export */}
        {isLoggedIn && podReady && podUrl && (
          <section className="card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-primary" />
              <h2 className="font-manrope font-semibold text-ink text-base">
                Struktur Schema.org di Solid Pod & Portabilitas Data
              </h2>
            </div>

            <ul className="text-xs text-ink-soft space-y-1.5 font-mono bg-surface-subtle p-4 rounded-xl">
              <li>/trace/projects/&lt;id&gt;.ttl → schema:Project + schema:OrganizationRole</li>
              <li>/trace/contributions/&lt;id&gt;.ttl → schema:CreativeWork</li>
              <li>/trace/evidence/&lt;id&gt;.ttl → schema:MediaObject | schema:DigitalDocument</li>
              <li>/trace/attestations/&lt;id&gt;.ttl → schema:Review + schema:Rating</li>
              <li>/trace/portfolios/&lt;id&gt;.ttl → schema:Collection</li>
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-muted max-w-sm">
                Unduh seluruh catatanmu sebagai berkas JSON-LD standar (<code className="text-ink">@context: &quot;https://schema.org&quot;</code>) agar mudah dipindahkan atau diuji di Schema.org Validator.
              </p>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportJsonLd()}
                className="btn-secondary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 shrink-0"
              >
                {exporting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                Ekspor JSON-LD
              </button>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  )
}
