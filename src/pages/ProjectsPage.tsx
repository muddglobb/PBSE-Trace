import { Link } from 'react-router-dom'
import { Plus, FolderOpen } from 'lucide-react'

export default function ProjectsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-surface border-b border-border px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-manrope font-extrabold text-xl text-ink tracking-tight">
          TR<span className="text-primary">ACE</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-muted">
          <Link to="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link>
          <Link to="/projects" className="text-primary font-semibold">Proyek</Link>
          <Link to="/contributions" className="hover:text-ink transition-colors">Kontribusi</Link>
          <Link to="/portfolio" className="hover:text-ink transition-colors">Portofolio</Link>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-manrope font-bold text-3xl text-ink">Proyek</h1>
            <p className="text-muted mt-1">Kelola proyek-proyek yang kamu ikuti.</p>
          </div>
          <button className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Buat Proyek
          </button>
        </div>

        {/* Empty state */}
        <div className="card p-16 text-center">
          <FolderOpen className="w-14 h-14 text-border mx-auto mb-5" />
          <h2 className="font-manrope font-semibold text-ink-soft text-xl mb-3">
            Belum ada proyek
          </h2>
          <p className="text-muted text-sm max-w-sm mx-auto mb-6">
            Mulai dari aktivitas yang sedang kamu kerjakan — riset, pengembangan, desain, atau lainnya.
          </p>
          <button className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Buat Proyek
          </button>
        </div>
      </main>
    </div>
  )
}
