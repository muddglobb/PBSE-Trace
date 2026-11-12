import { useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'

const DEFAULT_IDP = import.meta.env.VITE_SOLID_IDP || 'https://solidcommunity.net'

interface UseSolidAuthReturn {
  isLoggedIn: boolean
  webId: string | null
  isLoading: boolean
  login: (idp?: string) => Promise<void>
  logout: () => Promise<void>
}

/**
 * Custom hook for Solid authentication.
 *
 * Wraps the AuthContext to provide a convenient interface for components
 * that need to handle login/logout flows. If no identity provider is
 * passed to `login()`, it defaults to VITE_SOLID_IDP from the environment,
 * falling back to solidcommunity.net.
 */
export function useSolidAuth(): UseSolidAuthReturn {
  const { isLoggedIn, webId, isLoading, login: ctxLogin, logout } = useAuth()

  const login = useCallback(
    async (idp: string = DEFAULT_IDP) => {
      await ctxLogin(idp)
    },
    [ctxLogin]
  )

  return {
    isLoggedIn,
    webId,
    isLoading,
    login,
    logout,
  }
}
