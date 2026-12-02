import { useSyncExternalStore } from 'react'
import { WifiOff } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'

function subscribe(listener: () => void) {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

export function NetworkStatus() {
  const { t } = useLanguage()
  const online = useSyncExternalStore(subscribe, () => navigator.onLine)
  if (online) return null

  return (
    <div className="notice notice-warning mb-4 flex items-start gap-2" role="status">
      <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {t('Anda sedang offline. Sambungkan kembali untuk memuat atau menyimpan data Pod.', 'You are offline. Reconnect to load or save Pod data.')}
    </div>
  )
}
