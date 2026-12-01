import { useCallback, useEffect, useState } from 'react'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { describeSolidError } from '@/lib/solid'
import {
  createContribution,
  deleteContribution,
  listContributions,
  updateContribution,
} from '@/services/contributionService'
import type { ContributionInput } from '@/lib/validation'
import type { Contribution } from '@/types'

export function useContributions() {
  const { session, podUrl, isLoggedIn, podReady } = useSolidAuth()
  const [contributions, setContributions] = useState<Contribution[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isLoggedIn || !podUrl || !podReady) {
      setContributions([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await listContributions(session, podUrl)
      setContributions(data)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memuat kontribusi dari Solid Pod.'))
    } finally {
      setLoading(false)
    }
  }, [session, podUrl, isLoggedIn, podReady])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const add = useCallback(
    async (input: ContributionInput) => {
      if (!podUrl) throw new Error('Solid Pod belum terhubung.')
      const created = await createContribution(session, podUrl, input)
      setContributions((prev) => [created, ...prev])
      return created
    },
    [session, podUrl]
  )

  const edit = useCallback(
    async (contribution: Contribution, input: ContributionInput) => {
      const updated = await updateContribution(session, contribution, input)
      setContributions((prev) => prev.map((c) => (c.uri === updated.uri ? updated : c)))
      return updated
    },
    [session]
  )

  const remove = useCallback(
    async (contribution: Contribution) => {
      await deleteContribution(session, contribution)
      setContributions((prev) => prev.filter((c) => c.uri !== contribution.uri))
    },
    [session]
  )

  return { contributions, loading, error, refresh, add, edit, remove }
}
