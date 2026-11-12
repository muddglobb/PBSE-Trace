import { Link } from 'react-router-dom'
import { Share2, User } from 'lucide-react'
import { useSolidAuth } from '@/hooks/useSolidAuth'

export default function PortfolioPage() {
  const { webId, isLoggedIn } = useSolidAuth()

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
          <Link to="/portfolio" className="text-primary font-semibold">Portofolio</Link>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-manrope font-bold text-3xl text-ink">Portofolio</h1>
            <p className="text-muted mt-1">
              Kontribusi yang kamu pilih untuk dibagikan secara publik.
            </p>
          </div>
          {isLoggedIn && webId && (
            <div className="flex items-center gap-2 text-sm text-muted">
              <Share2 className="w-4 h-4" />
              <span className="truncate max-w-xs">{webId}</span>
            </div>
          )}
        </div>

        {/* Empty state */}
        <div className="card p-16 text-center">
          <User className="w-14 h-14 text-border mx-auto mb-5" />
          <h2 className="font-manrope font-semibold text-ink-soft text-xl mb-3">
            Portofolio masih kosong
          </h2>
          <p className="text-muted text-sm max-w-sm mx-auto mb-6">
            Tandai kontribusimu sebagai &quot;publik&quot; agar tampil di sini dan bisa dibagikan ke rekruter atau kolaborator.
          </p>
          <Link to="/contributions" className="btn-primary inline-flex items-center gap-2">
            Lihat Kontribusi
          </Link>
        </div>
      </main>
    </div>
  )
}
