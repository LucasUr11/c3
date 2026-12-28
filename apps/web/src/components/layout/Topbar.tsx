import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Menu, Search, UserRound } from 'lucide-react'
import { useWorkspace } from '../../context/WorkspaceContext'
import { initials } from '../../lib/utils'

const TITLES: Record<string, string> = {
  '/overview': 'Vista general',
  '/contents': 'Contenidos',
  '/calendar': 'Calendario',
  '/ideas': 'Ideas',
  '/stats': 'Estadísticas',
}

interface TopbarProps {
  onOpenMenu: () => void
  onOpenSpace: () => void
}

export function Topbar({ onOpenMenu, onOpenSpace }: TopbarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { workspace } = useWorkspace()
  const [search, setSearch] = useState('')

  const currentTitle = TITLES[location.pathname] ?? 'Estudio C3'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const term = search.trim()
    navigate(term ? `/contents?q=${encodeURIComponent(term)}` : '/contents')
    setSearch('')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-ink-100/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1480px] items-center gap-3 px-4 sm:px-6 lg:px-9">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-600 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="size-5" />
        </button>

        <div className="hidden min-w-0 shrink-0 items-center gap-2 sm:flex">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
            Estudio C3
          </span>
          <span className="text-ink-300">/</span>
          <span className="truncate text-xs font-semibold text-ink-700">{currentTitle}</span>
        </div>

        <form onSubmit={handleSubmit} className="ml-auto w-full max-w-md lg:max-w-lg" role="search">
          <label className="relative block">
            <span className="sr-only">Buscar contenidos</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar contenidos, ideas, formatos…"
              className="h-10 w-full rounded-xl border border-ink-100 bg-ink-50/70 pl-10 pr-16 text-sm text-ink-800 outline-none transition placeholder:text-ink-400 focus:border-brand-300 focus:bg-white focus:ring-4 focus:ring-brand-100"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-ink-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-ink-400 sm:block">
              Enter
            </span>
          </label>
        </form>

        <button
          type="button"
          onClick={onOpenSpace}
          className="ml-auto hidden items-center gap-2.5 rounded-xl border border-ink-100 bg-white py-1.5 pl-1.5 pr-3 text-left shadow-sm transition hover:border-brand-200 sm:flex lg:ml-0"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-ink-950 text-[10px] font-bold text-white">
            {initials(workspace?.name ?? 'Studio Creativo')}
          </span>
          <span className="hidden text-xs font-semibold text-ink-800 xl:block">Mi espacio</span>
          <UserRound className="size-4 text-ink-400 xl:hidden" />
        </button>

        <button
          type="button"
          onClick={onOpenSpace}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-500 sm:hidden"
          aria-label="Mi espacio"
        >
          <UserRound className="size-4" />
        </button>
      </div>
    </header>
  )
}
