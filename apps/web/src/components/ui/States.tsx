import type { ReactNode } from 'react'
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from './Button'

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('size-5 animate-spin', className)} aria-hidden="true" />
}

export function LoadingState({ label = 'Cargando información…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-ink-100 bg-white px-6 py-16 text-center">
      <Spinner className="text-brand-500" />
      <p className="text-sm text-ink-500">{label}</p>
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-label="Cargando vista">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-2xl border border-ink-100 bg-white" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="h-80 animate-pulse rounded-2xl border border-ink-100 bg-white xl:col-span-2" />
        <div className="h-80 animate-pulse rounded-2xl border border-ink-100 bg-white" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-ink-100 bg-white" />
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-red-100 bg-white px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
        <AlertTriangle className="size-6" />
      </div>
      <div className="max-w-md">
        <h3 className="text-base font-semibold text-ink-900">No pudimos cargar esta vista</h3>
        <p className="mt-1 text-sm leading-6 text-ink-500">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" leftIcon={<RefreshCw className="size-4" />} onClick={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </div>
  )
}

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-ink-200 bg-ink-50/40 px-6 py-14 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="flex size-12 items-center justify-center rounded-2xl bg-white text-brand-500 shadow-sm">
          {icon}
        </div>
      ) : null}
      <div className="max-w-sm">
        <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-ink-500">{description}</p>
      </div>
      {action}
    </div>
  )
}
