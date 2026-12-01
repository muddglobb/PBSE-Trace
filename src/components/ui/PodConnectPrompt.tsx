import { Link, useLocation } from 'react-router-dom'
import { AlertTriangle, CloudOff, Loader2, RefreshCw } from 'lucide-react'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import type { ReactNode } from 'react'

export const POST_LOGIN_PATH_KEY = 'trace:postLoginPath'

export function PodConnectPrompt({
  title = 'Hubungkan Solid Pod untuk mulai',
  description = 'Semua proyek, kontribusi, bukti, dan portofolio TRACE disimpan langsung di Solid Pod milikmu dengan format Schema.org.',
}: {
  title?: string
  description?: string
}) {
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
      <div className="card p-12 text-center">
        <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto mb-4" />
        <h2 className="font-manrope font-semibold text-lg text-ink mb-1">
          {isInitializingPod ? 'Menyiapkan ruang data /trace/ di Solid Pod…' : 'Memeriksa sesi Solid…'}
        </h2>
        <p className="text-sm text-muted">
          Membaca profil WebID dan memastikan container Pod tersedia.
        </p>
      </div>
    )
  }

  if (isLoggedIn && authError) {
    return (
      <div className="card p-10 text-center border-coral/40">
        <AlertTriangle className="w-10 h-10 text-coral mx-auto mb-3" />
        <h2 className="font-manrope font-semibold text-lg text-ink mb-2">
          Inisialisasi Solid Pod belum selesai
        </h2>
        <p className="text-sm text-muted max-w-md mx-auto mb-5">{authError}</p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button
            type="button"
            onClick={() => void retryPodInit()}
            className="btn-primary text-sm inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Coba Lagi
          </button>
          <Link to="/settings" className="btn-secondary text-sm">
            Buka Pengaturan Pod
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="card p-12 text-center">
      <div className="w-14 h-14 rounded-2xl bg-lavender text-primary flex items-center justify-center mx-auto mb-4">
        <CloudOff className="w-7 h-7" />
      </div>
      <h2 className="font-manrope font-bold text-xl text-ink mb-2">{title}</h2>
      <p className="text-sm text-muted max-w-md mx-auto mb-6">{description}</p>
      <Link
        to="/settings"
        onClick={handleRememberReturnPath}
        className="btn-primary inline-flex items-center gap-2 text-sm"
      >
        Hubungkan Solid Pod
      </Link>
    </div>
  )
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#D96C5F]/40 bg-[#FDECEA] px-4 py-3 text-sm text-[#5A241E] flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-semibold underline hover:no-underline"
        >
          Coba lagi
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
    <div className="card p-12 text-center">
      <div className="mx-auto mb-4 flex justify-center text-muted">{icon}</div>
      <h2 className="font-manrope font-semibold text-ink-soft text-lg mb-2">{title}</h2>
      <p className="text-muted text-sm max-w-md mx-auto mb-6">{description}</p>
      {action}
    </div>
  )
}
