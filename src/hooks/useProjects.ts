import { useCallback, useEffect, useState } from 'react'
import { useSolidAuth } from '@/hooks/useSolidAuth'
import { describeSolidError } from '@/lib/solid'
import {
  createProject,
  deleteProject,
  listProjects,
  setProjectArchived,
  updateProject,
} from '@/services/projectService'
import type { ProjectInput } from '@/lib/validation'
import type { Project } from '@/types'

export function useProjects() {
  const { session, podUrl, isLoggedIn, podReady } = useSolidAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isLoggedIn || !podUrl || !podReady) {
      setProjects([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await listProjects(session, podUrl)
      setProjects(data)
    } catch (err) {
      setError(describeSolidError(err, 'Gagal memuat daftar proyek dari Solid Pod.'))
    } finally {
      setLoading(false)
    }
  }, [session, podUrl, isLoggedIn, podReady])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const add = useCallback(
    async (input: ProjectInput) => {
      if (!podUrl) throw new Error('Solid Pod belum terhubung.')
      const created = await createProject(session, podUrl, input)
      setProjects((prev) => [created, ...prev])
      return created
    },
    [session, podUrl]
  )

  const edit = useCallback(
    async (project: Project, input: ProjectInput) => {
      const updated = await updateProject(session, project, input)
      setProjects((prev) => prev.map((p) => (p.uri === updated.uri ? updated : p)))
      return updated
    },
    [session]
  )

  const toggleArchive = useCallback(
    async (project: Project, archived: boolean) => {
      const updated = await setProjectArchived(session, project, archived)
      setProjects((prev) => prev.map((p) => (p.uri === updated.uri ? updated : p)))
      return updated
    },
    [session]
  )

  const remove = useCallback(
    async (project: Project) => {
      await deleteProject(session, project)
      setProjects((prev) => prev.filter((p) => p.uri !== project.uri))
    },
    [session]
  )

  return { projects, loading, error, refresh, add, edit, toggleArchive, remove }
}
