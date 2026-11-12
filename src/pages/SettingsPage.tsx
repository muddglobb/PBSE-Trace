import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Settings, Unplug, Plug, CheckCircle2, XCircle } from 'lucide-react'
import { useSolidAuth } from '@/hooks/useSolidAuth'

const DEFAULT_IDP = import.meta.env.VITE_SOLID_IDP || 'https://solidcommunity.net'

export default function SettingsPage() {
  const { isLoggedIn, webId, isLoading, login, logout } = useSolidAuth()
  const [idp, setIdp] = useState(DEFAULT_IDP)
  const [connecting, setConnecting] = useState(false)

  const handleConnect = async () => {
    setConnecting(true)
    try {
      await login(idp)
    } finally {
      setConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    await logout()
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-surface border-b border-border px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-manrope font-extrabold text-xl text-ink tracking-tight">
          TR<span className="text-primary">ACE</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-muted">
          <Link to="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link>
          <Link to="/projects" className="hover:text-ink transition-colors">Proyek</Link>
          <Link to="/contributions" className="hover:text-ink transition-colors">Kontribusi</Link>
          <Link to="/portfolio" className="hover:text-ink transition-colors">Portofolio</Link>
        </nav>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-8 flex items-center gap-3">
          <Settings className="w-7 h-7 text-primary" />
          <div>
            <h1 className="font-manrope font-bold text-3xl text-ink">Pengaturan</h1>
            <p className="text-muted mt-0.5">Kelola koneksi Solid Pod kamu.</p>
          </div>
        </div>

        {/* Pod Connection Card */}
        <div className="card p-6 mb-6">
          <div className="flex items-center gap-3 mb-5">
            <h2 className="font-manrope font-semibold text-ink text-lg">Koneksi Solid Pod</h2>
            {isLoading ? (
              <span className="text-xs bg-surface-subtle text-muted px-2 py-1 rounded-full">
                Memuat…
              </span>
            ) : isLoggedIn ? (
              <span className="inline-flex items-center gap-1 text-xs bg-sky text-teal font-semibold px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Terhubung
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
              <div>
                <label className="text-xs font-semibold text-muted uppercase tracking-wide block mb-1">
                  WebID
                </label>
                <p className="text-sm text-ink-soft bg-surface-subtle px-4 py-3 rounded-lg break-all font-mono">
                  {webId}
                </p>
              </div>
              <button
                onClick={handleDisconnect}
                className="inline-flex items-center gap-2 text-sm font-semibold text-coral border border-coral/30 bg-[#FDECEA] hover:bg-coral hover:text-white px-5 py-2.5 rounded-lg transition-colors"
              >
                <Unplug className="w-4 h-4" />
                Putuskan Koneksi
              </button>
            </div>
          ) : (
            <div className="space-y-4">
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
                  className="w-full text-sm text-ink border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 bg-surface"
                />
                <p className="text-xs text-muted mt-1.5">
                  Contoh: solidcommunity.net, solidweb.org, inrupt.net
                </p>
              </div>
              <button
                onClick={handleConnect}
                disabled={connecting || isLoading}
                className="btn-primary inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Plug className="w-4 h-4" />
                {connecting ? 'Menghubungkan…' : 'Hubungkan Solid Pod'}
              </button>
            </div>
          )}
        </div>

        <p className="text-xs text-muted text-center">
          Data kamu disimpan sepenuhnya di Solid Pod milikmu — bukan di server TRACE.{' '}
          <a
            href="https://solidproject.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Pelajari lebih lanjut
          </a>
        </p>
      </main>
    </div>
  )
}
