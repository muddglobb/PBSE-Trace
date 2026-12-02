import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Navigate, Routes, Route } from 'react-router-dom'
import { useLanguage } from '@/contexts/LanguageContext'
import { LoadingPanel } from '@/components/ui/LoadingPanel'
import LandingPage from '@/pages/LandingPage'

const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const ProjectsPage = lazy(() => import('@/pages/ProjectsPage'))
const ProjectDetailPage = lazy(() => import('@/pages/ProjectDetailPage'))
const JoinProjectPage = lazy(() => import('@/pages/JoinProjectPage'))
const ContributionsPage = lazy(() => import('@/pages/ContributionsPage'))
const ContributionDetailPage = lazy(() => import('@/pages/ContributionDetailPage'))
const AttestPage = lazy(() => import('@/pages/AttestPage'))
const RequestsPage = lazy(() => import('@/pages/RequestsPage'))
const PortfolioPage = lazy(() => import('@/pages/PortfolioPage'))
const PublicPortfolioPage = lazy(() => import('@/pages/PublicPortfolioPage'))
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const PodLayout = lazy(() => import('@/components/layout/PodLayout'))

function MissingPage() {
  const { t } = useLanguage()
  return (
    <main className="mx-auto max-w-xl space-y-4 px-5 py-16">
      <h1 className="trace-title">{t('Halaman tidak ditemukan', 'Page not found')}</h1>
      <p className="text-muted">{t('Periksa tautan yang Anda buka atau kembali ke ruang kerja TRACE.', 'Check your link or return to the TRACE workspace.')}</p>
      <Link className="btn-primary inline-flex items-center" to="/dashboard">{t('Buka ruang kerja', 'Open workspace')}</Link>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <Suspense fallback={<main className="mx-auto max-w-4xl px-5 py-12"><LoadingPanel /></main>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/view" element={<PublicPortfolioPage />} />
          <Route path="/inspect" element={<Navigate to="/dashboard" replace />} />
          <Route element={<PodLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/detail" element={<ProjectDetailPage />} />
            <Route path="/projects/join" element={<JoinProjectPage />} />
            <Route path="/contributions" element={<ContributionsPage />} />
            <Route path="/contributions/detail" element={<ContributionDetailPage />} />
            <Route path="/attest" element={<AttestPage />} />
            <Route path="/requests" element={<RequestsPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<MissingPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
