import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useWorkspace } from './context/WorkspaceContext'
import { AppShell } from './components/layout/AppShell'
import { Button } from './components/ui/Button'
import { CalendarPage } from './pages/CalendarPage'
import { ContentsPage } from './pages/ContentsPage'
import { IdeasPage } from './pages/IdeasPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OverviewPage } from './pages/OverviewPage'
import { StatsPage } from './pages/StatsPage'

function BrandMark() {
  return (
    <span className="relative flex size-12 items-center justify-center rounded-2xl bg-ink-950 text-base font-extrabold tracking-[-0.04em] text-white shadow-[0_16px_40px_-18px_rgba(25,21,38,0.9)]">
      C3
      <span className="absolute -right-1 -top-1 size-3.5 rounded-full bg-coral-500" />
    </span>
  )
}

function WorkspaceGate() {
  const { loading, error, workspace, refresh } = useWorkspace()

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas px-6">
        <BrandMark />
        <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
          <Loader2 className="size-4 animate-spin text-brand-500" />
          Preparando tu espacio de trabajo…
        </div>
      </div>
    )
  }

  if (error || !workspace) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-6">
        <div className="w-full max-w-md rounded-3xl border border-ink-100 bg-white p-7 text-center shadow-card">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertTriangle className="size-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-[-0.02em] text-ink-950">
            No pudimos abrir Estudio C3
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-500">
            {error ?? 'No encontramos un workspace activo en la API.'}
          </p>
          <p className="mt-2 text-xs leading-5 text-ink-400">
            Verificá que el backend esté corriendo en http://localhost:3001.
          </p>
          <Button className="mt-5 w-full" onClick={() => void refresh()} leftIcon={<RefreshCw className="size-4" />}>
            Reintentar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/contents" element={<ContentsPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/ideas" element={<IdeasPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return <WorkspaceGate />
}
