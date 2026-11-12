import { Link } from 'react-router-dom'
import { Plus, FolderOpen, FileText, Clock } from 'lucide-react'
import { useSolidAuth } from '@/hooks/useSolidAuth'

const statCards = [
  {
    label: 'Proyek Aktif',
    value: '0',
    icon: FolderOpen,
    color: 'text-primary bg-lavender',
  },
  {
    label: 'Kontribusi',
    value: '0',
    icon: FileText,
    color: 'text-teal bg-sky',
  },
  {
    label: 'Menunggu Konfirmasi',
    value: '0',
    icon: Clock,
    color: 'text-coral bg-[#FDECEA]',
  },
]

export default function DashboardPage() {
  const { webId, isLoggedIn } = useSolidAuth()

  const displayName = webId
    ? webId.split('/').filter(Boolean).pop() ?? 'Pengguna'
    : 'Pengguna'

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="bg-surface border-b border-border px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-manrope font-extrabold text-xl text-ink tracking-tight">
          TR<span className="text-primary">ACE</span>
        </Link>
        <div className="flex items-center gap-4">
          {isLoggedIn ? (
            <span className="text-sm text-muted truncate max-w-xs">{webId}</span>
          ) : (
            <Link to="/settings" className="btn-primary text-sm py-2 px-4">
              Hubungkan Pod
            </Link>
          )}
          <Link to="/settings" className="w-8 h-8 rounded-full bg-lavender text-primary font-bold text-sm flex items-center justify-center uppercase">
            {displayName.charAt(0)}
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Greeting */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-manrope font-bold text-3xl text-ink">
              Selamat datang kembali 👋
            </h1>
            <p className="text-muted mt-1">
              Dokumentasikan kontribusimu hari ini.
            </p>
          </div>
          <Link to="/contributions" className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Catat Kontribusi
          </Link>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
          {statCards.map((card) => {
            const Icon = card.icon
            return (
              <div key={card.label} className="card p-6 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-3xl font-manrope font-extrabold text-ink">{card.value}</p>
                  <p className="text-muted text-sm">{card.label}</p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Recent Activity Placeholder */}
        <div className="card p-10 text-center">
          <FileText className="w-12 h-12 text-border mx-auto mb-4" />
          <h2 className="font-manrope font-semibold text-ink-soft text-lg mb-2">
            Belum ada aktivitas terbaru
          </h2>
          <p className="text-muted text-sm mb-6">
            Mulai dengan mencatat kontribusi pertamamu atau membuat proyek baru.
          </p>
          <div className="flex gap-3 justify-center">
            <Link to="/projects" className="btn-secondary text-sm py-2 px-4">
              Buat Proyek
            </Link>
            <Link to="/contributions" className="btn-primary text-sm py-2 px-4">
              Catat Kontribusi
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
