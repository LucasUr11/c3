import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Compass className="size-7" />
      </span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">Error 404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-ink-950">
        Esta vista todavía no existe
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-500">
        Puede que el enlace esté roto o que la página se haya movido. Volvé al centro de comando.
      </p>
      <Link
        to="/overview"
        className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-[0_8px_22px_-10px_rgba(124,76,232,0.75)] transition hover:bg-brand-700"
      >
        Ir a la vista general
      </Link>
    </div>
  )
}
