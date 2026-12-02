import { Link, NavLink } from 'react-router-dom'
import { BadgeCheck, Briefcase, ClipboardList, Cloud, CloudOff, FolderOpen, Inbox, LayoutDashboard, Plus, Settings } from 'lucide-react'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { useLanguage } from '@/contexts/LanguageContext'
import { LanguageSelect } from '@/components/ui/LanguageSelect'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { NetworkStatus } from '@/components/ui/NetworkStatus'
import type { ReactNode } from 'react'

const destinations = [
  { to: '/dashboard', id: 'Ringkasan', en: 'Overview', icon: LayoutDashboard },
  { to: '/projects', id: 'Proyek', en: 'Projects', icon: FolderOpen },
  { to: '/contributions', id: 'Kontribusi', en: 'Contributions', icon: ClipboardList },
  { to: '/portfolio', id: 'Portofolio', en: 'Portfolio', icon: Briefcase },
  { to: '/requests', id: 'Permintaan', en: 'Requests', icon: Inbox },
  { to: '/attest', id: 'Konfirmasi', en: 'Reviews', icon: BadgeCheck },
  { to: '/settings', id: 'Pengaturan', en: 'Settings', icon: Settings, desktop: true },
]

export function AppShell({ children }: { children: ReactNode }) {
  const { podReady, isLoading, isInitializingPod } = useSolidAuth()
  const { t } = useLanguage()
  const PodIcon = podReady ? Cloud : CloudOff

  return (
    <div className="workspace">
      <a href="#trace-main" className="trace-skip-link">{t('Langsung ke konten', 'Skip to content')}</a>
      <header className="workspace-bar">
        <Link to="/" className="trace-wordmark" aria-label={t('TRACE, halaman utama', 'TRACE home')}>TRACE</Link>
        <div className="workspace-tools">
          <LanguageSelect />
          <ThemeToggle />
          <NavLink to="/settings" className="workspace-pod">
            <PodIcon size={18} aria-hidden="true" />
            <span>{isLoading || isInitializingPod ? t('Memeriksa Pod…', 'Checking Pod…') : podReady ? t('Pod terhubung', 'Pod connected') : t('Hubungkan Pod', 'Connect Pod')}</span>
          </NavLink>
        </div>
      </header>
      <aside className="workspace-sidebar">
        <Link to="/contributions?new=1" className="btn-primary workspace-create">
          <Plus size={18} aria-hidden="true" /> {t('Catat kontribusi', 'Record contribution')}
        </Link>
        <nav className="workspace-nav" aria-label={t('Navigasi utama', 'Main navigation')}>
          {destinations.map(({ to, id, en, icon: Icon, desktop }) => (
            <NavLink key={to} to={to} className={desktop ? 'workspace-nav-desktop' : undefined} aria-label={t(id, en)}>
              <Icon size={18} aria-hidden="true" />
              {to === '/contributions' ? (
                <>
                  <span className="hidden md:inline">{t(id, en)}</span>
                  <span className="md:hidden">{t('Catatan', 'Records')}</span>
                </>
              ) : <span>{t(id, en)}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main id="trace-main" tabIndex={-1} className="workspace-main trace-main">
        <div className="workspace-content">
          <NetworkStatus />
          {children}
        </div>
      </main>
    </div>
  )
}
