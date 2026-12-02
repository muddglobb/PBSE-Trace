import { Link, useLocation } from 'react-router-dom'
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Cloud,
  CloudOff,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  Loader2,
  BadgeCheck,
  Plus,
  SearchCode,
  Settings,
} from 'lucide-react'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { cn, fallbackNameFromWebId } from '@/lib/utils'
import type { ReactNode } from 'react'

interface AppShellProps {
  children: ReactNode
}

const navItems = [
  { to: '/dashboard', label: 'Beranda', icon: LayoutDashboard },
  { to: '/projects', label: 'Proyek', icon: FolderOpen },
  { to: '/contributions', label: 'Kontribusi', icon: ClipboardList },
  { to: '/portfolio', label: 'Portofolio', icon: Briefcase },
  { to: '/requests', label: 'Permintaan', icon: Inbox },
  { to: '/attest', label: 'Konfirmasi', icon: BadgeCheck },
  { to: '/inspect', label: 'Inspector Pod', icon: SearchCode },
]

export function AppShell({ children }: AppShellProps) {
  const location = useLocation()
  const { isLoggedIn, webId, profileName, podReady, isInitializingPod, isLoading } = useSolidAuth()

  const displayName = profileName || fallbackNameFromWebId(webId)

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`)

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:fixed md:inset-y-0 bg-surface border-r border-border z-20">
        <div className="px-6 py-5 border-b border-border flex items-center justify-between">
          <Link to="/" className="font-manrope font-extrabold text-xl text-ink tracking-tight">
            TR<span className="text-primary">ACE</span>
          </Link>
          <span className="text-[11px] font-semibold bg-lavender text-primary px-2 py-0.5 rounded-full">
            Solid
          </span>
        </div>

        <div className="p-4">
          <Link
            to="/contributions?new=1"
            className="btn-primary w-full inline-flex items-center justify-center gap-2 text-sm py-2.5 px-4"
          >
            <Plus className="w-4 h-4" />
            Catat Kontribusi
          </Link>
        </div>

        <nav className="flex-1 px-3 space-y-1" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  active
                    ? 'bg-lavender text-primary font-semibold'
                    : 'text-ink-soft hover:bg-surface-subtle hover:text-ink'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Pod Status Footer */}
        <div className="p-3 border-t border-border space-y-1">
          <Link
            to="/settings"
            aria-current={isActive('/settings') ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
              isActive('/settings')
                ? 'bg-lavender text-primary font-semibold'
                : 'text-ink-soft hover:bg-surface-subtle hover:text-ink'
            )}
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Pengaturan & Pod</span>
          </Link>

          <Link
            to="/settings"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-subtle hover:bg-lavender/50 transition-colors"
          >
            {isLoading || isInitializingPod ? (
              <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
            ) : isLoggedIn && podReady ? (
              <CheckCircle2 className="w-4 h-4 text-teal shrink-0" />
            ) : isLoggedIn ? (
              <Cloud className="w-4 h-4 text-primary shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-muted shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink truncate">
                {isLoggedIn ? displayName : 'Pod belum terhubung'}
              </p>
              <p className="text-[11px] text-muted truncate">
                {isInitializingPod
                  ? 'Menyiapkan /trace/…'
                  : isLoggedIn && podReady
                    ? 'Solid Pod aktif'
                    : isLoggedIn
                      ? 'Perlu inisialisasi'
                      : 'Klik untuk hubungkan'}
              </p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-20 bg-surface border-b border-border px-4 py-3 flex items-center justify-between">
        <Link to="/" className="font-manrope font-extrabold text-lg text-ink tracking-tight">
          TR<span className="text-primary">ACE</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/settings"
            className={cn(
              'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-full',
              isLoggedIn && podReady
                ? 'bg-sky text-teal'
                : 'bg-surface-subtle text-muted'
            )}
          >
            {isLoggedIn && podReady ? (
              <>
                <Cloud className="w-3.5 h-3.5" />
                Pod Aktif
              </>
            ) : (
              <>
                <CloudOff className="w-3.5 h-3.5" />
                Hubungkan Pod
              </>
            )}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 md:pl-60 pb-20 md:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          {children}
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-border z-20 grid grid-cols-5"
      >
        {[
          { to: '/dashboard', label: 'Beranda', icon: LayoutDashboard },
          { to: '/projects', label: 'Proyek', icon: FolderOpen },
          { to: '/contributions', label: 'Kontribusi', icon: ClipboardList },
          { to: '/portfolio', label: 'Portofolio', icon: Briefcase },
          { to: '/settings', label: 'Pod', icon: Settings },
        ].map((item) => {
          const Icon = item.icon
          const active = isActive(item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center py-2 text-[11px] font-medium gap-0.5',
                active ? 'text-primary font-semibold' : 'text-muted'
              )}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
