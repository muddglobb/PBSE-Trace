import { useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'

export const DEFAULT_SOLID_IDP =
  import.meta.env.VITE_SOLID_IDP || 'https://solidcommunity.net'

/**
 * Custom hook wrapping AuthContext with a default Solid Identity Provider.
 */
export function useSolidAuth() {
  const {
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
    login: ctxLogin,
    logout,
    retryPodInit,
    selectPodUrl,
  } = useAuth()

  const login = useCallback(
    async (idp: string = DEFAULT_SOLID_IDP) => {
      await ctxLogin(idp)
    },
    [ctxLogin]
  )

  return {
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
}
