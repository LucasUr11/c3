import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, errorMessage } from '../api/client'
import type { UpdateWorkspaceInput, Workspace } from '../api/types'

const STORAGE_KEY = 'estudio-c3.active-workspace'

interface WorkspaceContextValue {
  workspace: Workspace | null
  workspaces: Workspace[]
  loading: boolean
  error: string | null
  selectWorkspace: (id: string) => void
  refresh: () => Promise<void>
  saveWorkspace: (input: UpdateWorkspaceInput) => Promise<Workspace>
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [defaultWorkspace, allWorkspaces] = await Promise.all([
        api.getDefaultWorkspace(),
        api.listWorkspaces(),
      ])
      setWorkspaces(allWorkspaces)
      const storedId = window.localStorage.getItem(STORAGE_KEY)
      const active = allWorkspaces.find((item) => item.id === storedId) ?? defaultWorkspace
      setWorkspace(active)
      window.localStorage.setItem(STORAGE_KEY, active.id)
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const selectWorkspace = useCallback(
    (id: string) => {
      const next = workspaces.find((item) => item.id === id)
      if (!next) return
      setWorkspace(next)
      window.localStorage.setItem(STORAGE_KEY, next.id)
    },
    [workspaces],
  )

  const saveWorkspace = useCallback(
    async (input: UpdateWorkspaceInput) => {
      if (!workspace) throw new Error('No hay un workspace activo.')
      const updated = await api.updateWorkspace(workspace.id, input)
      setWorkspace(updated)
      setWorkspaces((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
      return updated
    },
    [workspace],
  )

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      workspaces,
      loading,
      error,
      selectWorkspace,
      refresh: load,
      saveWorkspace,
    }),
    [workspace, workspaces, loading, error, selectWorkspace, load, saveWorkspace],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useWorkspace debe usarse dentro de WorkspaceProvider')
  return context
}
