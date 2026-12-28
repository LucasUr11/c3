import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ActionItem {
  label: string
  icon?: ReactNode
  onSelect: () => void
  tone?: 'default' | 'danger'
  disabled?: boolean
}

export interface ActionSection {
  label?: string
  items: ActionItem[]
}

interface ActionMenuProps {
  sections: ActionSection[]
  label?: string
  align?: 'left' | 'right'
}

export function ActionMenu({ sections, label = 'Abrir acciones', align = 'right' }: ActionMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={cn(
          'flex size-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-800',
          open && 'bg-ink-100 text-ink-800',
        )}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreHorizontal className="size-4" />
      </button>
      {open ? (
        <div
          role="menu"
          className={cn(
            'animate-enter absolute z-30 mt-1 w-52 overflow-hidden rounded-xl border border-ink-100 bg-white p-1.5 shadow-lifted',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {sections.map((section, sectionIndex) => (
            <div key={section.label ?? sectionIndex}>
              {sectionIndex > 0 ? <div className="my-1 h-px bg-ink-100" /> : null}
              {section.label ? (
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                  {section.label}
                </p>
              ) : null}
              {section.items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false)
                    item.onSelect()
                  }}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40',
                    item.tone === 'danger'
                      ? 'text-red-600 hover:bg-red-50'
                      : 'text-ink-700 hover:bg-ink-50 hover:text-ink-950',
                  )}
                >
                  {item.icon ? <span className="shrink-0 text-ink-400">{item.icon}</span> : null}
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
