import { Outlet } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'

export default function PodLayout() {
  return <AuthProvider><Outlet /></AuthProvider>
}
