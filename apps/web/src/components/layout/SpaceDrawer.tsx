import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, Clock3, Crown, Loader2, Settings2, X } from 'lucide-react'
import { errorMessage } from '../../api/client'
import type { WorkspacePlan } from '../../api/types'
import { useWorkspace } from '../../context/WorkspaceContext'
import { formatDate, initials } from '../../lib/utils'
import { Button } from '../ui/Button'
import { FormError, FormField, Input, Select } from '../ui/Form'
import { useToast } from '../ui/Toast'

const TIMEZONES = [
  'America/Argentina/Cordoba',
  'America/Argentina/Buenos_Aires',
  'America/Santiago',
  'America/Mexico_City',
  'America/Bogota',
  'America/Lima',
  'America/New_York',
  'Europe/Madrid',
  'UTC',
]

interface SpaceDrawerProps {
  open: boolean
  onClose: () => void
}

export function SpaceDrawer({ open, onClose }: SpaceDrawerProps) {
  const { workspace, saveWorkspace } = useWorkspace()
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [timezone, setTimezone] = useState('America/Argentina/Cordoba')
  const [plan, setPlan] = useState<WorkspacePlan>('free')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !workspace) return
    setName(workspace.name)
    setTimezone(workspace.timezone)
    setPlan(workspace.plan)
    setFormError(null)
  }, [open, workspace])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open || !workspace) return null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    try {
      await saveWorkspace({ name: name.trim(), timezone, plan })
      toast('Espacio actualizado correctamente.')
      onClose()
    } catch (saveError) {
      setFormError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[75] flex justify-end">
      <button
        type="button"
        aria-label="Cerrar mi espacio"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink-950/40 backdrop-blur-[2px]"
      />
      <aside className="animate-enter relative flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-ink-100 bg-white shadow-lifted">
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-ink-950 text-sm font-bold text-white">
              {initials(workspace.name)}
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand-600">
                Mi espacio
              </p>
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink-950">{workspace.name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-ink-400 transition hover:bg-ink-50 hover:text-ink-800"
            aria-label="Cerrar"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                <Crown className="size-3.5" /> Plan
              </span>
              <p className="mt-1.5 text-sm font-semibold text-ink-900">
                {workspace.plan === 'pro' ? 'Pro' : 'Free'}
              </p>
            </div>
            <div className="rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                <Clock3 className="size-3.5" /> Zona horaria
              </span>
              <p className="mt-1.5 truncate text-sm font-semibold text-ink-900">
                {workspace.timezone.split('/').pop()?.replaceAll('_', ' ')}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2">
              <Settings2 className="size-4 text-brand-500" />
              <h3 className="text-sm font-semibold text-ink-900">Datos del espacio</h3>
            </div>

            <FormField label="Nombre del workspace" htmlFor="workspace-name" required>
              <Input
                id="workspace-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Studio Creativo"
                maxLength={80}
                required
              />
            </FormField>

            <FormField label="Zona horaria" htmlFor="workspace-timezone">
              <Select
                id="workspace-timezone"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
              >
                {TIMEZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replaceAll('_', ' ')}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Plan" htmlFor="workspace-plan">
              <Select
                id="workspace-plan"
                value={plan}
                onChange={(event) => setPlan(event.target.value as WorkspacePlan)}
              >
                <option value="free">Free</option>
                <option value="pro">Pro</option>
              </Select>
            </FormField>

            <FormError message={formError} />

            <Button type="submit" className="w-full" loading={saving}>
              <Check className="size-4" />
              Guardar cambios
            </Button>
          </form>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
            <p className="text-xs font-semibold text-ink-900">Detalles del workspace</p>
            <dl className="mt-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">ID</dt>
                <dd className="truncate font-mono text-ink-700">{workspace.id}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">Creado</dt>
                <dd className="font-medium text-ink-700">{formatDate(workspace.createdAt)}</dd>
              </div>
            </dl>
          </div>

          <p className="text-[11px] leading-5 text-ink-400">
            La personalización de marca, la generación con IA y los planes de pago se van a
            habilitar más adelante. La estructura ya está preparada para conectarlos.
          </p>
        </div>

        {saving ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-brand-100">
            <Loader2 className="size-3 animate-spin text-brand-500" />
          </div>
        ) : null}
      </aside>
    </div>,
    document.body,
  )
}
