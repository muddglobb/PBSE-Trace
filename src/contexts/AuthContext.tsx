import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react'
import {
  getDefaultSession,
  handleIncomingRedirect,
  type Session,
} from '@inrupt/solid-client-authn-browser'

interface AuthState {
  session: Session
  isLoggedIn: boolean
  webId: string | null
  isLoading: boolean
  login: (identityProvider: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const session = getDefaultSession()
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [webId, setWebId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Handle redirect after login
    handleIncomingRedirect({
      restorePreviousSession: true,
    }).then((info) => {
      if (info?.isLoggedIn && info.webId) {
        setIsLoggedIn(true)
        setWebId(info.webId)
      }
    }).finally(() => {
      setIsLoading(false)
    })

    // Listen for session changes
    session.onLogin(() => {
      setIsLoggedIn(true)
      setWebId(session.info.webId ?? null)
    })

    session.onLogout(() => {
      setIsLoggedIn(false)
      setWebId(null)
    })
  }, [session])

  const login = useCallback(async (identityProvider: string) => {
    await session.login({
      oidcIssuer: identityProvider,
      redirectUrl: window.location.href,
      clientName: 'TRACE',
    })
  }, [session])

  const logout = useCallback(async () => {
    await session.logout()
  }, [session])

  const value: AuthState = {
    session,
    isLoggedIn,
    webId,
    isLoading,
    login,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
