import { useLanguage } from '@/contexts/LanguageContext'
import { translateMessage } from '@/lib/uiMessages'
import { Link, useLocation } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CloudOff, Loader2, RefreshCw } from 'lucide-react'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import type { ReactNode } from 'react'

export const POST_LOGIN_PATH_KEY = 'trace:postLoginPath'

export function PodConnectPrompt({
  title,
  description,
}: {
  title?: string
  description?: string
}) {
  const { t, language } = useLanguage()
  const location = useLocation()
  const { isLoading, isInitializingPod, authError, retryPodInit, isLoggedIn } = useSolidAuth()

  const handleRememberReturnPath = () => {
    const target = `${location.pathname}${location.search}`
    if (target && target !== '/settings') {
      window.sessionStorage.setItem(POST_LOGIN_PATH_KEY, target)
    }
  }

  if (isLoading || isInitializingPod) {
    return (
      <div role="status" className="card px-5 py-10 text-center sm:p-12">
        <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto mb-4" />
        <h2 className="font-semibold text-lg text-ink mb-1">
          {isInitializingPod ? t("Menyiapkan ruang TRACE di Solid Pod…", "Setting up your Solid Pod…") : t("Memeriksa sesi Solid…", "Checking your Solid session…")}
        </h2>
        <p className="text-sm text-muted">{t("Memeriksa profil WebID dan penyimpanan Pod.", "Checking your WebID profile and Pod storage.")}
        </p>
      </div>
    )
  }

  if (isLoggedIn && authError) {
    return (
      <div className="card p-10 text-center border-coral/40">
        <AlertTriangle className="w-10 h-10 text-danger-ink mx-auto mb-3" />
        <h2 className="font-semibold text-lg text-ink mb-2">{t("Penyiapan Solid Pod belum selesai", "Solid Pod setup incomplete")}
        </h2>
        <p className="text-sm text-muted max-w-md mx-auto mb-5">{translateMessage(authError, language)}</p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button
            type="button"
            onClick={() => void retryPodInit()}
            className="btn-primary text-sm inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />{t("Coba lagi", "Try again")}
          </button>
          <Link to="/settings" className="btn-secondary text-sm">{t("Buka pengaturan Pod", "Open Pod settings")}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <section className="connection-panel">
      <div className="connection-icon">
        <CloudOff size={22} aria-hidden="true" />
      </div>
      <div>
        <h2>{title ?? t('Penyimpanan Solid Pod', 'Solid Pod storage')}</h2>
        <p>{description ?? t('Pilih penyedia identitas Solid untuk mengakses tempat penyimpanan Anda.', 'Choose your Solid identity provider to access your storage.')}</p>
      </div>
      <Link
        to="/settings"
        onClick={handleRememberReturnPath}
        className="btn-primary inline-flex items-center gap-2 text-sm"
      >
        {t('Hubungkan Solid Pod', 'Connect Solid Pod')} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  )
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  const { language, t } = useLanguage()
  return (
    <div
      role="alert"
      className="trace-alert flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 break-words">{translateMessage(message, language)}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold underline hover:no-underline"
        >{t("Coba lagi", "Try again")}
        </button>
      )}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="card px-5 py-10 text-center sm:p-12">
      <div aria-hidden="true" className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-surface-subtle text-primary">{icon}</div>
      <h2 className="font-semibold text-ink-soft text-lg mb-2">{title}</h2>
      <p className="text-muted text-sm max-w-md mx-auto">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
