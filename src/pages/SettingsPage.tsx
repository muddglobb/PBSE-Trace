import { useLanguage } from '@/contexts/LanguageContext'
import { translateMessage, type UiMessage } from '@/lib/uiMessages'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  Plug,
  RefreshCw,
  Shield,
  Unplug,
  UserX,
  XCircle,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBanner, POST_LOGIN_PATH_KEY } from '@/components/ui/PodConnectPrompt'
import { DEFAULT_SOLID_IDP, useSolidAuth } from '@/hooks/useSolidAuth'
import {
  describeSolidError,
  getTraceContainerUrl,
  setResourceAgentRead,
  setResourcePublicRead,
} from '@/lib/solid'
import { auditPodAccess, type AuditedResource } from '@/services/accessAuditService'
import { fallbackNameFromWebId, isSafeInternalPath } from '@/lib/utils'

const IDP_PRESETS = [
  { label: 'solidcommunity.net', url: 'https://solidcommunity.net' },
  { label: 'solidweb.org', url: 'https://solidweb.org' },
  { label: 'inrupt.net', url: 'https://login.inrupt.com' },
  ...(import.meta.env.DEV
    ? [{ label: 'Local CSS (:3000)', url: 'http://localhost:3000' }]
    : []),
]

export default function SettingsPage() {
  const { t, language } = useLanguage()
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
      if (returnTo) {
        window.sessionStorage.removeItem(POST_LOGIN_PATH_KEY)
        if (isSafeInternalPath(returnTo) && returnTo !== '/settings') {
          navigate(returnTo, { replace: true })
        }
      }
    }
  }, [isLoggedIn, podReady, navigate])

  const [idp, setIdp] = useState(DEFAULT_SOLID_IDP)
  const [connecting, setConnecting] = useState(false)

  // D4: Privacy & ACL Audit state
  const [auditing, setAuditing] = useState(false)
  const [auditResult, setAuditResult] = useState<{ pod: string; complete: boolean } | null>(null)
  const [auditItems, setAuditItems] = useState<AuditedResource[]>([])
  const displayedAudit = auditResult?.pod === podUrl ? auditResult : null
  const [auditError, setAuditError] = useState<string | null>(null)
  const [auditMessage, setAuditMessage] = useState<UiMessage | null>(null)
  const [revokingKey, setRevokingKey] = useState<string | null>(null)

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

  const handleRunAclAudit = async () => {
    if (!podUrl) return
    setAuditing(true)
    setAuditError(null)
    setAuditMessage(null)
    setAuditResult(null)
    try {
      const result = await auditPodAccess(session, podUrl)
      setAuditItems(result.items)
      setAuditResult({ pod: podUrl, complete: result.isComplete })
    } catch (err) {
      setAuditError(describeSolidError(err, 'Gagal memindai izin akses (ACL) pada Solid Pod.'))
    } finally {
      setAuditing(false)
    }
  }

  const handleRevokePublic = async (item: AuditedResource) => {
    setRevokingKey(`${item.uri}:public`)
    setAuditError(null)
    setAuditMessage(null)
    try {
      await setResourcePublicRead(session, item.uri, false)
      if (item.binaryUri) {
        await setResourcePublicRead(session, item.binaryUri, false)
      }
      setAuditItems((prev) =>
        prev
          .map((it) => (it.uri === item.uri ? { ...it, isPublicRead: false } : it))
          .filter((it) => it.isPublicRead || it.agentReadWebIds.length > 0)
      )
      setAuditMessage([`Akses publik ke "${item.title}" dicabut.`, `Public access to "${item.title}" was revoked.`])
    } catch (err) {
      setAuditError(describeSolidError(err, 'Gagal mencabut akses publik.'))
    } finally {
      setRevokingKey(null)
    }
  }

  const handleRevokeAgent = async (item: AuditedResource, agentWebId: string) => {
    setRevokingKey(`${item.uri}:${agentWebId}`)
    setAuditError(null)
    setAuditMessage(null)
    try {
      await setResourceAgentRead(session, item.uri, agentWebId, false)
      if (item.binaryUri) {
        await setResourceAgentRead(session, item.binaryUri, agentWebId, false)
      }
      setAuditItems((prev) =>
        prev
          .map((it) =>
            it.uri === item.uri
              ? { ...it, agentReadWebIds: it.agentReadWebIds.filter((w) => w !== agentWebId) }
              : it
          )
          .filter((it) => it.isPublicRead || it.agentReadWebIds.length > 0)
      )
      setAuditMessage(
        [`Akses baca ${fallbackNameFromWebId(agentWebId)} ke "${item.title}" dicabut.`, `Read access for ${fallbackNameFromWebId(agentWebId)} to "${item.title}" was revoked.`]
      )
    } catch (err) {
      setAuditError(describeSolidError(err, 'Gagal mencabut akses kolaborator.'))
    } finally {
      setRevokingKey(null)
    }
  }

  return (
    <AppShell>
      <div className="max-w-2xl space-y-6">
        <div className="trace-page-heading">
            <h1 className="trace-title">{t("Pengaturan dan Solid Pod", "Settings and Solid Pod")}
            </h1>
            <p className="text-muted text-sm mt-0.5">{t("Kelola koneksi Pod dan periksa akses berbagi.", "Manage your Pod connection and review sharing permissions.")}
            </p>
        </div>

        {authError && <ErrorBanner message={authError} onRetry={() => void retryPodInit()} />}
        <section className="card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-ink text-lg">{t("Koneksi Solid Pod", "Solid Pod connection")}</h2>
            {isLoading || isInitializingPod ? (
              <span className="inline-flex items-center gap-1.5 text-xs bg-surface-subtle text-muted px-2.5 py-1 rounded-full">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {isInitializingPod ? t('Menyiapkan /trace/…', 'Setting up /trace/…') : t("Memuat…", "Loading…")}
              </span>
            ) : isLoggedIn && podReady ? (
              <span className="inline-flex items-center gap-1 text-xs bg-success-surface text-success-ink font-semibold px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />{t("Terhubung", "Connected")}
              </span>
            ) : isLoggedIn ? (
              <span className="inline-flex items-center gap-1 text-xs bg-warning-surface text-warning-ink font-semibold px-2.5 py-1 rounded-full">{t("Terhubung · perlu penyiapan", "Connected · setup required")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs bg-danger-surface text-danger-ink font-semibold px-2.5 py-1 rounded-full">
                <XCircle className="w-3.5 h-3.5" />{t("Belum terhubung", "Not connected")}
              </span>
            )}
          </div>

          {isLoggedIn && webId ? (
            <div className="space-y-4">
              {profileName && (
                <div>
                  <span className="text-xs font-semibold text-muted block mb-1">{t("Nama profil WebID", "WebID profile name")}
                  </span>
                  <p className="text-sm font-semibold text-ink">{profileName}</p>
                </div>
              )}

              <div>
                <span className="text-xs font-semibold text-muted block mb-1">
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
                    className="text-xs font-semibold text-muted block mb-1"
                  >{t("Pilih Solid Pod (pim:storage)", "Choose Solid Pod (pim:storage)")}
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
                    <span className="text-xs font-semibold text-muted block mb-1">{t("Lokasi kontainer TRACE", "TRACE container location")}
                    </span>
                    <a
                      href={getTraceContainerUrl(podUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary bg-accent/40 px-3.5 py-2.5 rounded-lg break-all font-mono flex items-center justify-between gap-2 hover:underline"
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
                    <RefreshCw className="w-4 h-4" />{t("Siapkan ulang /trace/", "Set up /trace/ again")}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-danger-ink border border-coral/30 bg-danger-surface hover:bg-danger-action hover:text-white px-4 py-2.5 rounded-lg transition-colors"
                >
                  <Unplug className="w-4 h-4" />{t("Putuskan koneksi", "Disconnect")}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">{t("TRACE menyimpan catatan kontribusi di Solid Pod pilihan Anda. Anda mengatur siapa yang dapat mengaksesnya.", "TRACE saves contribution records in the Solid Pod you choose. You control who can access them.")}
              </p>

              <div>
                <label
                  htmlFor="idp-input"
                  className="text-xs font-semibold text-muted block mb-1.5"
                >{t("URL penyedia identitas", "Identity provider URL")}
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
                          ? 'bg-accent text-primary border-primary/30 font-semibold'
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
                {connecting ? t("Membuka penyedia identitas…", "Opening identity provider…") : t("Hubungkan Solid Pod", "Connect Solid Pod")}
              </button>
            </div>
          )}
        </section>

        {/* D4: Active Access & Privacy Audit Dashboard */}
        {isLoggedIn && podReady && podUrl && (
          <section className="card p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink text-base flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />{t("Audit akses dan privasi", "Access and privacy audit")}
                </h2>
                <p className="text-xs text-muted mt-0.5">{t("Periksa sumber daya di ", "Find resources in ")}<code className="text-ink">/trace/</code>{t(" yang terbuka untuk publik atau dibagikan ke WebID tertentu. Anda dapat mencabut akses di sini.", " that are public or shared with specific WebIDs. You can revoke access here.")}
                </p>
              </div>
              <button
                type="button"
                disabled={auditing || revokingKey !== null}
                onClick={() => void handleRunAclAudit()}
                className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 shrink-0"
              >
                {auditing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                {auditing ? t("Memeriksa akses…", "Checking access…") : t("Periksa akses aktif", "Check active access")}
              </button>
            </div>

            {auditError && <ErrorBanner message={auditError} onRetry={() => void handleRunAclAudit()} />}
            {displayedAudit && !displayedAudit.complete && (
              <div className="notice notice-warning" role="status">
                <p className="font-semibold">{t('Pemeriksaan akses belum lengkap', 'Access check is incomplete')}</p>
                <p>{t('Beberapa berkas atau izin tidak dapat dibaca. Periksa koneksi Pod lalu coba lagi.', 'Some records or permissions could not be read. Check your Pod connection and try again.')}</p>
              </div>
            )}
            {auditMessage && (
              <div className="notice notice-success" role="status">
                {translateMessage(auditMessage, language)}
              </div>
            )}

            {displayedAudit?.complete && auditItems.length === 0 && (
              <div className="notice flex items-center gap-2" role="status">
                <Lock className="size-4 shrink-0" aria-hidden="true" />{t('Tidak ditemukan akses publik atau akses lewat WebID pada berkas yang diperiksa.', 'No public or WebID access was found on the checked records.')}
              </div>
            )}

            {displayedAudit && auditItems.length > 0 && (
              <div className="space-y-3">
                {auditItems.map((item) => (
                  <div
                    key={item.uri}
                    className="rounded-xl border border-border bg-surface-subtle/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-primary bg-accent px-2 py-0.5 rounded-full">
                          {translateMessage(item.kind, language)}
                        </span>
                        <p className="text-sm font-semibold text-ink mt-1">{item.title}</p>
                        <p className="text-[11px] font-mono text-muted break-all">{item.uri}</p>
                      </div>

                      {item.isPublicRead && (
                        <button
                          type="button"
                          disabled={revokingKey !== null}
                          onClick={() => void handleRevokePublic(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-danger-ink border border-coral/30 bg-danger-surface hover:bg-danger-action hover:text-white px-2.5 py-1.5 rounded-lg transition-colors shrink-0 disabled:opacity-60"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          {revokingKey === `${item.uri}:public` ? t('Mencabut…', 'Revoking…') : t("Cabut akses publik", "Revoke public access")}
                        </button>
                      )}
                    </div>

                    {item.agentReadWebIds.length > 0 && (
                      <div className="pt-2 border-t border-border/60 space-y-1.5">
                        <p className="text-[11px] font-semibold text-muted">{t("Dibagikan ke WebID (", "Shared with WebIDs (")}{item.agentReadWebIds.length}):
                        </p>
                        {item.agentReadWebIds.map((agent) => (
                          <div
                            key={agent}
                            className="flex items-center justify-between gap-2 text-[11px] bg-surface px-2.5 py-1.5 rounded-lg border border-border/60"
                          >
                            <span className="font-mono text-ink-soft break-all">{agent}</span>
                            <button
                              type="button"
                              disabled={revokingKey !== null}
                              onClick={() => void handleRevokeAgent(item, agent)}
                              className="inline-flex items-center gap-1 text-danger-ink font-semibold hover:underline shrink-0 disabled:opacity-60"
                            >
                              <UserX className="w-3.5 h-3.5" />{t("Cabut akses", "Revoke access")}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] text-muted">{t("Pencabutan akses mencegah pembacaan berikutnya dari Pod. Penerima masih dapat menyimpan salinan yang sudah diunduh.", "Revoking access prevents future reads from the Pod. Recipients may keep copies they already downloaded.")}
            </p>
          </section>
        )}
      </div>
    </AppShell>
  )
}
