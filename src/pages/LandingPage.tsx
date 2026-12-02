import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BadgeCheck, Paperclip } from 'lucide-react'
import { LanguageSelect } from '@/components/ui/LanguageSelect'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useLanguage } from '@/contexts/LanguageContext'

export default function LandingPage() {
  const { t, locale } = useLanguage()

  return (
    <div className="trace-landing">
      <header className="landing-width landing-header">
        <Link to="/" className="trace-wordmark" aria-label={t('TRACE, halaman utama', 'TRACE home')}>TRACE</Link>
        <div className="workspace-tools"><LanguageSelect /><ThemeToggle /></div>
      </header>

      <main>
        <div className="landing-band">
        <section className="landing-width landing-intro">
          <div className="landing-copy">
            <h1>{t('Dokumentasikan hasil kerja proyek Anda.', 'Document your project work.')}</h1>
            <p>{t(
              'Simpan catatan pekerjaan, bukti, dan konfirmasi rekan di Solid Pod Anda. Pilih kontribusi yang ingin ditampilkan di portofolio.',
              'Keep work records, evidence, and peer reviews in your Solid Pod. Choose which contributions to share in your portfolio.',
            )}</p>
            <Link to="/dashboard" className="btn-primary inline-flex items-center gap-3">
              {t('Buka ruang kerja', 'Open workspace')} <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <figure className="landing-record">
            <figcaption>{t('Contoh kontribusi', 'Sample contribution')}</figcaption>
            <article>
              <div className="landing-record-meta">
                <span>{t('Proyek Sistem Perpustakaan', 'Library System Project')}</span>
                <time dateTime="2026-11-18">{new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date('2026-11-18'))}</time>
              </div>
              <h2>{t('Merancang alur peminjaman buku', 'Designing the book checkout flow')}</h2>
              <p>{t('Menyederhanakan formulir peminjaman dan menguji alurnya bersama tim.', 'Simplified the checkout form and tested the flow with the team.')}</p>
              <ul>
                <li><Paperclip size={18} aria-hidden="true" /><span>{t('Bukti terlampir', 'Evidence attached')}<small>{t('Prototipe formulir peminjaman', 'Checkout form prototype')}</small></span></li>
                <li><BadgeCheck size={18} aria-hidden="true" /><span>{t('Dikonfirmasi rekan', 'Confirmed by a teammate')}<small>{t('Rekan meninjau desain dan hasil uji.', 'A teammate reviewed the design and test results.')}</small></span></li>
              </ul>
            </article>
          </figure>
        </section>
        </div>

        <section className="landing-width landing-flow" aria-label={t('Alur kerja TRACE', 'How TRACE works')}>
          <div><h2>{t('Catat pekerjaan', 'Record work')}</h2><p>{t('Kelompokkan hasil kerja berdasarkan proyek dan peran Anda.', 'Organise your work by project and role.')}</p></div>
          <div><h2>{t('Lampirkan bukti', 'Attach evidence')}</h2><p>{t('Tambahkan berkas atau tautan, lalu minta rekan meninjau kontribusi.', 'Add files or links and ask teammates to review your contribution.')}</p></div>
          <div><h2>{t('Pilih yang dibagikan', 'Choose what to share')}</h2><p>{t('Publikasikan kontribusi pilihan untuk lamaran atau laporan.', 'Publish selected contributions for an application or report.')}</p></div>
        </section>

        <section className="landing-width landing-privacy" aria-labelledby="landing-privacy-title">
          <div>
            <h2 id="landing-privacy-title">{t('Tersimpan di Solid Pod Anda', 'Stored in your Solid Pod')}</h2>
            <p>{t('Anda mengatur siapa yang dapat membaca catatan dan bukti yang Anda bagikan.', 'You control who can read the records and evidence you share.')}</p>
          </div>
          <a href="https://solidproject.org" target="_blank" rel="noopener noreferrer">
            {t('Kenali Solid Pod', 'Learn about Solid Pods')} <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </section>
      </main>

      <footer className="landing-width landing-footer">
        <span>Platform Based Software Engineering · UGM</span>
        <span>Dhimas Putra Sulistio &amp; Maulana Faris Al Ghifari</span>
      </footer>
    </div>
  )
}
