import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { api, errorMessage } from '../api/client'
import type { Idea, IdeaStatus } from '../api/types'
import { IdeaEditModal } from '../components/ideas/IdeaEditModal'
import { PromoteIdeaModal } from '../components/ideas/PromoteIdeaModal'
import { IdeaStatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Select, Textarea } from '../components/ui/Form'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState, ErrorState, PageSkeleton } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useWorkspace } from '../context/WorkspaceContext'
import { useApiQuery } from '../hooks/useApiQuery'
import { IDEA_STATUS_META, IDEA_STATUS_OPTIONS } from '../lib/constants'
import { cn, formatDate, formatRelative, truncate } from '../lib/utils'

const quickIdeaSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(1, 'Escribí al menos una línea para guardar la idea.')
    .max(4000, 'Máximo 4000 caracteres.'),
})

type QuickIdeaValues = z.infer<typeof quickIdeaSchema>

type IdeaFilter = IdeaStatus | 'all'

const IDEA_TABS: Array<{ value: IdeaFilter; label: string }> = [
  { value: 'all', label: 'Todas' },
  ...IDEA_STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label })),
]

export function IdeasPage() {
  const { workspace } = useWorkspace()
  const { toast } = useToast()
  const [filter, setFilter] = useState<IdeaFilter>('all')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<Idea | null>(null)
  const [promoting, setPromoting] = useState<Idea | null>(null)
  const [deleting, setDeleting] = useState<Idea | null>(null)
  const [deletingLoading, setDeletingLoading] = useState(false)
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<QuickIdeaValues>({
    resolver: zodResolver(quickIdeaSchema),
    defaultValues: { rawText: '' },
  })

  const allQuery = useApiQuery(
    async () => {
      if (!workspace) return []
      return api.listIdeas(workspace.id)
    },
    [workspace?.id],
  )

  const listQuery = useApiQuery(
    async () => {
      if (!workspace) return []
      return api.listIdeas(workspace.id, filter === 'all' ? undefined : filter)
    },
    [workspace?.id, filter],
  )

  const counts = useMemo(() => {
    const ideas = allQuery.data ?? []
    return {
      all: ideas.length,
      ...Object.fromEntries(
        (Object.keys(IDEA_STATUS_META) as IdeaStatus[]).map((status) => [
          status,
          ideas.filter((idea) => idea.status === status).length,
        ]),
      ),
    } as Record<IdeaFilter, number>
  }, [allQuery.data])

  const refresh = () => {
    allQuery.reload()
    listQuery.reload()
  }

  const onQuickCreate = handleSubmit(async (values) => {
    if (!workspace) return
    try {
      await api.createIdea({ workspaceId: workspace.id, rawText: values.rawText.trim() })
      toast('Idea capturada. Ya está guardada en tu banco.')
      reset({ rawText: '' })
      refresh()
    } catch (createError) {
      toast(errorMessage(createError), 'error')
    }
  })

  const toggleExpanded = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const changeStatus = async (idea: Idea, status: IdeaStatus) => {
    setStatusBusyId(idea.id)
    try {
      await api.updateIdea(idea.id, { status })
      toast(`Idea movida a ${IDEA_STATUS_META[status].label.toLowerCase()}.`)
      refresh()
    } catch (statusError) {
      toast(errorMessage(statusError), 'error')
    } finally {
      setStatusBusyId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeletingLoading(true)
    try {
      await api.deleteIdea(deleting.id)
      toast('Idea eliminada.')
      setDeleting(null)
      refresh()
    } catch (deleteError) {
      toast(errorMessage(deleteError), 'error')
    } finally {
      setDeletingLoading(false)
    }
  }

  if (!workspace) return null
  if (listQuery.loading && !listQuery.data) return <PageSkeleton />
  if (listQuery.error) return <ErrorState message={listQuery.error} onRetry={listQuery.reload} />

  const ideas = listQuery.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Banco de ideas"
        title="Ideas"
        description="Capturá rápido, desarrollá con notas y enviá a Contenidos cuando esté lista para producirse."
        actions={
          <Button
            onClick={() => document.getElementById('quick-idea')?.focus()}
            leftIcon={<Plus className="size-4" />}
          >
            Nueva idea
          </Button>
        }
      />

      <Card className="relative overflow-hidden border-brand-100 bg-gradient-to-br from-white via-white to-brand-50/60 p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-12 size-40 rounded-full bg-coral-100/50 blur-3xl" />
        <div className="relative">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-[0_10px_24px_-14px_rgba(124,76,232,0.9)]">
              <Lightbulb className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-950">Captura rápida</h2>
              <p className="mt-0.5 text-xs leading-5 text-ink-500">
                Una frase alcanza. Después la desarrollás cuando vuelvas con más contexto.
              </p>
            </div>
          </div>

          <form onSubmit={onQuickCreate} className="mt-4 space-y-3">
            <Textarea
              id="quick-idea"
              placeholder="Ej. “Lo que aprendí al publicar todos los días durante 30 días”…"
              rows={3}
              className="border-brand-100 bg-white text-[15px] leading-6 shadow-none focus:border-brand-400"
              {...register('rawText')}
            />
            {errors.rawText?.message ? (
              <p className="text-xs font-medium text-red-500">{errors.rawText.message}</p>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <p className="hidden text-[11px] text-ink-400 sm:block">
                Se guarda con estado <span className="font-semibold text-ink-600">Cruda</span> y sin
                categoría.
              </p>
              <Button type="submit" loading={isSubmitting} leftIcon={<Sparkles className="size-4" />}>
                Guardar idea
              </Button>
            </div>
          </form>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-ink-100 bg-white p-1 shadow-sm">
          {IDEA_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                filter === tab.value
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-ink-500 hover:bg-ink-50 hover:text-ink-800',
              )}
            >
              {tab.label}
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  filter === tab.value ? 'bg-white text-brand-600' : 'bg-ink-100 text-ink-500',
                )}
              >
                {allQuery.loading && !allQuery.data ? '–' : counts[tab.value]}
              </span>
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-500">
          <span className="font-semibold text-ink-800">{ideas.length}</span>{' '}
          {ideas.length === 1 ? 'idea guardada' : 'ideas guardadas'}
        </p>
      </div>

      {ideas.length === 0 ? (
        <EmptyState
          icon={<Lightbulb className="size-5" />}
          title={filter === 'all' ? 'Tu banco de ideas está vacío' : 'No hay ideas en este estado'}
          description={
            filter === 'all'
              ? 'Usá la captura rápida de arriba para guardar la primera. No hace falta que esté completa.'
              : 'Probá con otro filtro o mové una idea de estado desde su tarjeta.'
          }
          action={
            filter === 'all' ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => document.getElementById('quick-idea')?.focus()}
              >
                Escribir una idea
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setFilter('all')}>
                Ver todas
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {ideas.map((idea) => {
            const isExpanded = expanded.has(idea.id)
            const displayTitle = idea.title?.trim() || truncate(idea.rawText, 90)
            return (
              <Card
                key={idea.id}
                data-idea-id={idea.id}
                className={cn(
                  'overflow-hidden transition duration-300 hover:border-brand-200',
                  statusBusyId === idea.id && 'opacity-70',
                )}
              >
                <div className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Lightbulb className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <IdeaStatusBadge status={idea.status} />
                          <span className="text-[11px] text-ink-400">
                            {formatRelative(idea.updatedAt)}
                          </span>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold leading-5 text-ink-900">
                          {displayTitle}
                        </h3>
                        {idea.rawText.trim() !== displayTitle.trim() ? (
                          <p
                            className={cn(
                              'mt-1 whitespace-pre-line text-xs leading-5 text-ink-500',
                              !isExpanded && 'line-clamp-2',
                            )}
                          >
                            {idea.rawText}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 self-start">
                      <button
                        type="button"
                        onClick={() => setEditing(idea)}
                        className="flex size-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                        aria-label="Editar idea"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(idea)}
                        className="flex size-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-red-50 hover:text-red-500"
                        aria-label="Eliminar idea"
                      >
                        <Trash2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExpanded(idea.id)}
                        className="flex size-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                        aria-label={isExpanded ? 'Contraer idea' : 'Expandir idea'}
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="mt-4 space-y-3 border-t border-ink-50 pt-4">
                      <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-3.5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                          Notas de desarrollo
                        </p>
                        <p className="mt-1.5 whitespace-pre-line text-xs leading-5 text-ink-600">
                          {idea.notes?.trim() || 'Todavía no hay notas. Usá “Editar” para sumar ángulos, hooks o referencias.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-ink-400">
                        <span>Creada el {formatDate(idea.createdAt)}</span>
                        <span>Actualizada {formatRelative(idea.updatedAt)}</span>
                        {idea.promotedContentId ? (
                          <span className="font-medium text-brand-600">Vinculada a un contenido</span>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-col gap-3 border-t border-ink-50 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex items-center gap-2 text-[11px] font-medium text-ink-400">
                      Estado
                      <Select
                        value={idea.status}
                        onChange={(event) => void changeStatus(idea, event.target.value as IdeaStatus)}
                        controlSize="sm"
                        className="h-8 w-auto min-w-32"
                        aria-label={`Estado de ${displayTitle}`}
                      >
                        {IDEA_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </label>

                    {idea.status === 'promoted' ? (
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 className="size-4" /> Ya está en Contenidos
                        <Link to="/contents" className="text-brand-600 underline-offset-2 hover:underline">
                          Ver
                        </Link>
                      </span>
                    ) : (
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => setPromoting(idea)}
                        leftIcon={<ArrowRight className="size-4" />}
                      >
                        Enviar a Contenidos
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <IdeaEditModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        idea={editing}
        onSaved={refresh}
      />

      <PromoteIdeaModal
        open={promoting !== null}
        onClose={() => setPromoting(null)}
        idea={promoting}
        onPromoted={() => refresh()}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
        title="Eliminar idea"
        description={`Se va a eliminar “${deleting?.title ?? truncate(deleting?.rawText ?? '', 60)}” de forma permanente. Esta acción no se puede deshacer.`}
        loading={deletingLoading}
      />
    </div>
  )
}
