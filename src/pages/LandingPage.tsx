import { Link } from 'react-router-dom'
import { ArrowRight, FileText, Shield, Share2, BookOpen } from 'lucide-react'

const steps = [
  {
    icon: FileText,
    title: 'Record',
    description: 'Catat setiap kontribusi kamu — apa yang kamu kerjakan, kapan, dan dalam proyek apa.',
    color: 'bg-lavender text-primary',
  },
  {
    icon: Shield,
    title: 'Bukti',
    description: 'Lampirkan bukti nyata: link repositori, dokumen, screenshot, atau file apapun.',
    color: 'bg-sky text-teal',
  },
  {
    icon: BookOpen,
    title: 'Konfirmasi',
    description: 'Minta rekan satu tim untuk mengkonfirmasi kontribusimu sebagai attestasi.',
    color: 'bg-[#FFF4E5] text-[#B87333]',
  },
  {
    icon: Share2,
    title: 'Bagikan',
    description: 'Tampilkan portofolio kontribusimu — publik atau hanya untuk yang kamu pilih.',
    color: 'bg-[#FDECEA] text-coral',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b border-border bg-surface">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="font-manrope font-extrabold text-xl text-ink tracking-tight">
            TR<span className="text-primary">ACE</span>
          </span>
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="btn-secondary text-sm py-2 px-4">
              Masuk
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-lavender text-primary text-sm font-semibold px-4 py-1.5 rounded-full mb-8">
          <span className="w-2 h-2 rounded-full bg-primary inline-block" />
          Berbasis Solid Pod — Data milikmu sepenuhnya
        </div>
        <h1 className="font-manrope font-extrabold text-5xl md:text-6xl text-ink leading-tight mb-6">
          Your work should not disappear
          <br />
          <span className="text-primary">when a project ends.</span>
        </h1>
        <p className="text-ink-soft text-xl max-w-2xl mx-auto mb-10">
          TRACE membantu kamu mendokumentasikan kontribusi nyata dalam setiap proyek —
          lengkap dengan bukti dan konfirmasi dari rekan tim, tersimpan di Solid Pod milikmu sendiri.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/dashboard" className="btn-primary inline-flex items-center gap-2 text-base">
            Mulai Catat Kontribusi
            <ArrowRight className="w-5 h-5" />
          </Link>
          <a
            href="https://solidproject.org"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-base"
          >
            Apa itu Solid Pod?
          </a>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface border-t border-border py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="font-manrope font-bold text-3xl text-ink text-center mb-4">
            Cara Kerja
          </h2>
          <p className="text-muted text-center mb-12">
            Empat langkah sederhana untuk membangun rekam jejak kontribusimu.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step, index) => {
              const Icon = step.icon
              return (
                <div key={step.title} className="card p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${step.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-muted text-sm font-semibold">0{index + 1}</span>
                  </div>
                  <h3 className="font-manrope font-bold text-lg text-ink">{step.title}</h3>
                  <p className="text-muted text-sm leading-relaxed">{step.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center text-muted text-sm">
        <p>
          TRACE &mdash; Platform Based Software Engineering, Semester 5 &bull;{' '}
          Dhimas Putra Sulistio &amp; Maulana Faris Al Ghifari
        </p>
      </footer>
    </div>
  )
}
