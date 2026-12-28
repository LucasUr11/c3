import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  Check,
  ChevronsUpDown,
  LayoutDashboard,
  Library,
  Lightbulb,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import { useWorkspace } from '../../context/WorkspaceContext'
import { cn, initials } from '../../lib/utils'

const NAV_ITEMS = [
  { to: '/overview', label: 'Vista general', icon: LayoutDashboard },
  { to: '/contents', label: 'Contenidos', icon: Library },
  { to: '/calendar', label: 'Calendario', icon: CalendarDays },
  { to: '/ideas', label: 'Ideas', icon: Lightbulb },
  { to: '/stats', label: 'Estadísticas', icon: BarChart3 },
]

interface SidebarProps {
  open: boolean
  onClose: () => void
  onOpenSpace: () => void
}

export function AppSidebar({ open, onClose, onOpenSpace }: SidebarProps) {
  const { workspace, workspaces, selectWorkspace } = useWorkspace()
  const [selectorOpen, setSelectorOpen] = useState(false)
  const selectorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selectorOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!selectorRef.current?.contains(event.target as Node)) setSelectorOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [selectorOpen])

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-ink-950/35 backdrop-blur-[2px] lg:hidden"
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-ink-100 bg-[#fbfaff] transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-5 pb-5 pt-6">
          <NavLink to="/overview" onClick={onClose} className="flex items-center gap-3">
            <span className="relative flex size-10 items-center justify-center overflow-hidden rounded-2xl bg-ink-950 text-sm font-extrabold tracking-[-0.04em] text-white shadow-[0_10px_24px_-12px_rgba(25,21,38,0.9)]">
              C3
              <span className="absolute -right-1 -top-1 size-3 rounded-full bg-coral-500" />
            </span>
            <span>
              <span className="block font-display text-[15px] font-extrabold leading-none tracking-[-0.03em] text-ink-950">
                Estudio C3
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                Content Command
              </span>
            </span>
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-800 lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="px-4">
          <div ref={selectorRef} className="relative">
            <button
              type="button"
              onClick={() => setSelectorOpen((current) => !current)}
              className="flex w-full items-center gap-3 rounded-2xl border border-ink-100 bg-white p-2.5 text-left shadow-sm transition hover:border-brand-200"
              aria-haspopup="listbox"
              aria-expanded={selectorOpen}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-xs font-bold text-brand-700">
                {initials(workspace?.name ?? 'Studio Creativo')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-ink-900">
                  {workspace?.name ?? 'Studio Creativo'}
                </span>
                <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.1em] text-ink-400">
                  {workspace?.plan === 'pro' ? 'Plan Pro' : 'Workspace'}
                </span>
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-ink-400" />
            </button>

            {selectorOpen ? (
              <div
                role="listbox"
                className="animate-enter absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-lifted"
              >
                <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  Tus espacios
                </p>
                {workspaces.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={item.id === workspace?.id}
                    onClick={() => {
                      selectWorkspace(item.id)
                      setSelectorOpen(false)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-ink-50"
                  >
                    <span className="flex size-7 items-center justify-center rounded-lg bg-brand-50 text-[10px] font-bold text-brand-700">
                      {initials(item.name)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink-800">
                      {item.name}
                    </span>
                    {item.id === workspace?.id ? <Check className="size-4 text-brand-600" /> : null}
                  </button>
                ))}
                <div className="my-1 h-px bg-ink-100" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectorOpen(false)
                    onOpenSpace()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-ink-600 transition hover:bg-ink-50"
                >
                  <Settings2 className="size-4 text-ink-400" />
                  Configurar espacio
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <nav className="mt-6 flex-1 space-y-1 overflow-y-auto px-3">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
            Espacio de trabajo
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-brand-600 text-white shadow-[0_10px_24px_-16px_rgba(124,76,232,0.9)]'
                      : 'text-ink-600 hover:bg-white hover:text-ink-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'size-[18px] transition',
                        isActive ? 'text-white' : 'text-ink-400 group-hover:text-brand-500',
                      )}
                    />
                    <span>{item.label}</span>
                    {isActive ? <span className="ml-auto size-1.5 rounded-full bg-coral-400" /> : null}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="p-4">
          <div className="relative overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4">
            <div className="absolute -right-4 -top-4 size-16 rounded-full bg-coral-100/70 blur-xl" />
            <div className="relative">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                <Sparkles className="size-4" />
              </span>
              <p className="mt-3 text-xs font-semibold text-ink-900">C3 Labs</p>
              <p className="mt-1 text-[11px] leading-4 text-ink-500">
                Próximamente: asistente de ideas y guiones.
              </p>
              <span className="mt-2 inline-flex rounded-full bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-brand-600">
                Pronto
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
