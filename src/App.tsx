import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import LandingPage from '@/pages/LandingPage'
import DashboardPage from '@/pages/DashboardPage'
import ProjectsPage from '@/pages/ProjectsPage'
import ProjectDetailPage from '@/pages/ProjectDetailPage'
import JoinProjectPage from '@/pages/JoinProjectPage'
import ContributionsPage from '@/pages/ContributionsPage'
import ContributionDetailPage from '@/pages/ContributionDetailPage'
import AttestPage from '@/pages/AttestPage'
import RequestsPage from '@/pages/RequestsPage'
import InspectPage from '@/pages/InspectPage'
import PortfolioPage from '@/pages/PortfolioPage'
import PublicPortfolioPage from '@/pages/PublicPortfolioPage'
import SettingsPage from '@/pages/SettingsPage'

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/detail" element={<ProjectDetailPage />} />
          <Route path="/projects/join" element={<JoinProjectPage />} />
          <Route path="/contributions" element={<ContributionsPage />} />
          <Route path="/contributions/detail" element={<ContributionDetailPage />} />
          <Route path="/attest" element={<AttestPage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/inspect" element={<InspectPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/view" element={<PublicPortfolioPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
