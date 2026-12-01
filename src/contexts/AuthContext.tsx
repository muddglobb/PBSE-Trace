import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from 'react'
import {
  EVENTS,
  getDefaultSession,
  handleIncomingRedirect,
  type Session,
} from '@inrupt/solid-client-authn-browser'
import {
  describeSolidError,
  fetchWebIdProfile,
  initializeTraceContainer,
} from '@/lib/solid'

interface AuthState {
  session: Session
  isLoggedIn: boolean
  webId: string | null
  podUrl: string | null
  availablePodUrls: string[]
  profileName: string | null
  isLoading: boolean
  isInitializingPod: boolean
  podReady: boolean
  authError: string | null
  login: (identityProvider: string) => Promise<void>
  logout: () => Promise<void>
  retryPodInit: () => Promise<void>
  selectPodUrl: (podUrl: string) => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

function clearSolidAuthStorage() {
  const prefixes = ['solidClientAuthn:', 'solidClientAuthenticationUser:', 'oidc.']
  for (const store of [window.localStorage, window.sessionStorage]) {
    const keysToRemove: string[] = []
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i)
      if (key && prefixes.some((p) => key.startsWith(p))) {
        keysToRemove.push(key)
      }
    }
    for (const key of keysToRemove) {
      store.removeItem(key)
    }
  }
}

// Module-level singleton prevents React 18 StrictMode double-mount from
// triggering concurrent handleIncomingRedirect() calls (the second call
// returns undefined while tokenRequestInProgress is active, dropping the login).
let incomingRedirectPromise: ReturnType<typeof handleIncomingRedirect> | null = null

function resolveIncomingRedirect() {
  if (!incomingRedirectPromise) {
    const params = new URLSearchParams(window.location.search)
    const isOidcCallback = params.has('code') && params.has('state')

    incomingRedirectPromise = handleIncomingRedirect({
      restorePreviousSession: true,
    }).catch((err) => {
      console.error('[TRACE Solid Auth] handleIncomingRedirect failed:', err)
      // Wipe stale/corrupted Solid OIDC storage so a failed silent restore
      // never traps the user in a 400 loop on /.oidc/reg.
      clearSolidAuthStorage()
      incomingRedirectPromise = null
      if (isOidcCallback) {
        throw err
      }
      return undefined
    })
  }
  return incomingRedirectPromise
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const session = getDefaultSession()
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [webId, setWebId] = useState<string | null>(null)
  const [podUrl, setPodUrl] = useState<string | null>(null)
  const [availablePodUrls, setAvailablePodUrls] = useState<string[]>([])
  const [profileName, setProfileName] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isInitializingPod, setIsInitializingPod] = useState(false)
  const [podReady, setPodReady] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const initializedWebIdRef = useRef<string | null>(null)

  const bootstrapPod = useCallback(
    async (activeWebId: string, preferredPodUrl?: string) => {
      // Mark immediately before awaiting so concurrent onLogin + resolveIncomingRedirect
      // callbacks never trigger duplicate initializeTraceContainer() calls (409 Conflict).
      initializedWebIdRef.current = activeWebId
      setIsInitializingPod(true)
      setAuthError(null)
      try {
        const profile = await fetchWebIdProfile(activeWebId, session.fetch)
        setProfileName(profile.name)
        setAvailablePodUrls(profile.podUrls)

        const targetPod = preferredPodUrl ?? profile.podUrls[0] ?? null
        setPodUrl(targetPod)

        if (!targetPod) {
          initializedWebIdRef.current = null
          setPodReady(false)
          setAuthError(
            'Pod root URL (pim:storage) tidak ditemukan pada profil WebID kamu.'
          )
          return
        }

        await initializeTraceContainer(session, targetPod)
        setPodReady(true)
      } catch (err) {
        initializedWebIdRef.current = null
        setPodReady(false)
        setAuthError(
          describeSolidError(err, 'Gagal menginisialisasi container /trace/ di Solid Pod.')
        )
      } finally {
        setIsInitializingPod(false)
      }
    },
    [session]
  )

  useEffect(() => {
    let active = true

    const onLogin = () => {
      if (!active) return
      const currentWebId = session.info.webId ?? null
      setIsLoggedIn(true)
      setWebId(currentWebId)
      if (currentWebId && initializedWebIdRef.current !== currentWebId) {
        void bootstrapPod(currentWebId)
      }
    }

    const onLogout = () => {
      if (!active) return
      initializedWebIdRef.current = null
      setIsLoggedIn(false)
      setWebId(null)
      setPodUrl(null)
      setAvailablePodUrls([])
      setProfileName(null)
      setPodReady(false)
      setAuthError(null)
    }

    session.events.on(EVENTS.LOGIN, onLogin)
    session.events.on(EVENTS.SESSION_RESTORED, onLogin)
    session.events.on(EVENTS.LOGOUT, onLogout)

    resolveIncomingRedirect()
      .then((info) => {
        if (!active) return
        const resolvedIsLoggedIn = Boolean(info?.isLoggedIn || session.info.isLoggedIn)
        const resolvedWebId = info?.webId ?? session.info.webId ?? null
        if (resolvedIsLoggedIn && resolvedWebId) {
          setIsLoggedIn(true)
          setWebId(resolvedWebId)
          if (initializedWebIdRef.current !== resolvedWebId) {
            void bootstrapPod(resolvedWebId)
          }
        }
      })
      .catch((err) => {
        if (!active) return
        setAuthError(describeSolidError(err, 'Gagal memulihkan sesi Solid.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
      session.events.off(EVENTS.LOGIN, onLogin)
      session.events.off(EVENTS.SESSION_RESTORED, onLogin)
      session.events.off(EVENTS.LOGOUT, onLogout)
    }
  }, [session, bootstrapPod])

  const login = useCallback(
    async (identityProvider: string) => {
      setAuthError(null)
      const trimmed = identityProvider.trim()
      if (!trimmed) {
        setAuthError('Masukkan URL Solid Identity Provider terlebih dahulu.')
        return
      }
      try {
        // Clear any stale OIDC registration/session keys before a fresh login
        clearSolidAuthStorage()
        incomingRedirectPromise = null
        // Use a single canonical redirect URI so silent restores across routes always match
        const canonicalRedirectUrl = new URL('/settings', window.location.origin).href
        await session.login({
          oidcIssuer: trimmed,
          redirectUrl: canonicalRedirectUrl,
          clientName: 'TRACE',
        })
      } catch (err) {
        console.error('[TRACE Solid Auth] login failed:', err)
        setAuthError(
          describeSolidError(
            err,
            'Gagal memulai login ke Identity Provider. Periksa URL provider Solid kamu.'
          )
        )
        throw err
      }
    },
    [session]
  )

  const logout = useCallback(async () => {
    setAuthError(null)
    incomingRedirectPromise = null
    await session.logout({ logoutType: 'app' })
    clearSolidAuthStorage()
    initializedWebIdRef.current = null
    setIsLoggedIn(false)
    setWebId(null)
    setPodUrl(null)
    setAvailablePodUrls([])
    setProfileName(null)
    setPodReady(false)
  }, [session])

  const retryPodInit = useCallback(async () => {
    if (webId) {
      await bootstrapPod(webId, podUrl ?? undefined)
    }
  }, [webId, podUrl, bootstrapPod])

  const selectPodUrl = useCallback(
    async (newPodUrl: string) => {
      if (webId) {
        await bootstrapPod(webId, newPodUrl)
      }
    },
    [webId, bootstrapPod]
  )

  const value: AuthState = {
    session,
    isLoggedIn,
    webId,
    podUrl,
    availablePodUrls,
    profileName,
    isLoading,
    isInitializingPod,
    podReady,
    authError,
    login,
    logout,
    retryPodInit,
    selectPodUrl,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
