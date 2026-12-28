import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Card } from './Card'

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: string
  icon: ReactNode
  accent?: 'violet' | 'coral' | 'amber' | 'emerald' | 'sky' | 'ink'
  trend?: 'up' | 'down' | 'flat'
}

const ACCENTS: Record<NonNullable<StatCardProps['accent']>, string> = {
  violet: 'bg-brand-50 text-brand-600',
  coral: 'bg-coral-50 text-coral-500',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  sky: 'bg-sky-50 text-sky-600',
  ink: 'bg-ink-100 text-ink-700',
}

const TREND_ICONS = {
  up: <ArrowUpRight className="size-3.5" />,
  down: <ArrowDownRight className="size-3.5" />,
  flat: <Minus className="size-3.5" />,
}

export function StatCard({ label, value, hint, icon, accent = 'violet', trend }: StatCardProps) {
  return (
    <Card className="group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lifted">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">{label}</p>
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', ACCENTS[accent])}>
          {icon}
        </span>
      </div>
      <p className="mt-4 font-display text-[30px] font-bold leading-none tracking-[-0.04em] text-ink-950">
        {value}
      </p>
      {hint ? (
        <p className="mt-2 flex items-center gap-1 text-xs text-ink-400">
          {trend ? (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-semibold',
                trend === 'up' && 'text-emerald-600',
                trend === 'down' && 'text-coral-500',
                trend === 'flat' && 'text-ink-400',
              )}
            >
              {TREND_ICONS[trend]}
            </span>
          ) : null}
          {hint}
        </p>
      ) : null}
      <div className="pointer-events-none absolute -bottom-8 -right-7 size-24 rounded-full bg-brand-50/70 opacity-0 blur-2xl transition group-hover:opacity-100" />
    </Card>
  )
}
