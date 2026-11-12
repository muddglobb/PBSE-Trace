import { Link } from 'react-router-dom'
import { Plus, FileText } from 'lucide-react'

export default function ContributionsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-surface border-b border-border px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-manrope font-extrabold text-xl text-ink tracking-tight">
          TR<span className="text-primary">ACE</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-muted">
          <Link to="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link>
          <Link to="/projects" className="hover:text-ink transition-colors">Proyek</Link>
          <Link to="/contributions" className="text-primary font-semibold">Kontribusi</Link>
          <Link to="/portfolio" className="hover:text-ink transition-colors">Portofolio</Link>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-manrope font-bold text-3xl text-ink">Kontribusi</h1>
            <p className="text-muted mt-1">Semua kontribusi yang telah kamu catat.</p>
          </div>
          <button className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Catat Kontribusi
          </button>
        </div>

        {/* Empty state */}
        <div className="card p-16 text-center">
          <FileText className="w-14 h-14 text-border mx-auto mb-5" />
          <h2 className="font-manrope font-semibold text-ink-soft text-xl mb-3">
            Belum ada kontribusi
          </h2>
          <p className="text-muted text-sm max-w-sm mx-auto mb-6">
            Setiap kontribusi yang kamu catat akan muncul di sini lengkap dengan bukti dan status konfirmasi.
          </p>
          <button className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Catat Kontribusi
          </button>
        </div>
      </main>
    </div>
  )
}
