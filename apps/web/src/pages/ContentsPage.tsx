import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock3,
  Grid2X2,
  Lightbulb,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { api, errorMessage } from '../api/client'
import type { Content, ContentChannel, ContentFormat, ContentStatus, ProductionStage } from '../api/types'
import { ContentCard } from '../components/contents/ContentCard'
import { ContentFormModal } from '../components/contents/ContentFormModal'
import { ContentTable } from '../components/contents/ContentTable'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Input, Select } from '../components/ui/Form'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState, ErrorState, PageSkeleton } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useWorkspace } from '../context/WorkspaceContext'
import { useApiQuery } from '../hooks/useApiQuery'
import {
  CHANNEL_OPTIONS,
  CONTENT_STATUS_META,
  CONTENT_STATUS_OPTIONS,
  FORMAT_OPTIONS,
} from '../lib/constants'
import { cn } from '../lib/utils'

type StatusFilter = ContentStatus | 'all'
type ViewMode = 'grid' | 'list'

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  ...CONTENT_STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label })),
]

const SUMMARY = [
  {
    status: 'idea' as ContentStatus,
    label: 'Ideas',
    icon: Lightbulb,
    iconClass: 'bg-brand-50 text-brand-600',
    barClass: 'bg-brand-500',
  },
  {
    status: 'pending' as ContentStatus,
    label: 'Pendientes',
    icon: Clock3,
    iconClass: 'bg-amber-50 text-amber-600',
    barClass: 'bg-amber-500',
  },
  {
    status: 'published' as ContentStatus,
    label: 'Publicadas',
    icon: CheckCircle2,
    iconClass: 'bg-emerald-50 text-emerald-600',
    barClass: 'bg-emerald-500',
  },
]

export function ContentsPage() {
  const { workspace } = useWorkspace()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const [searchInput, setSearchInput] = useState(initialQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery.trim())
  const [status, setStatus] = useState<StatusFilter>('all')
  const [channel, setChannel] = useState<ContentChannel | 'all'>('all')
  const [format, setFormat] = useState<ContentFormat | 'all'>('all')
  const [view, setView] = useState<ViewMode>('grid')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Content | null>(null)
  const [deleting, setDeleting] = useState<Content | null>(null)
  const [deletingLoading, setDeletingLoading] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    setSearchInput(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const next = searchInput.trim()
      setDebouncedQuery(next)
      if (next !== (searchParams.get('q') ?? '')) {
        setSearchParams(next ? { q: next } : {}, { replace: true })
      }
    }, 350)
    return () => window.clearTimeout(timeout)
  }, [searchInput, searchParams, setSearchParams])

  const allQuery = useApiQuery(
    async () => {
      if (!workspace) return []
      return api.listContents({ workspaceId: workspace.id })
    },
    [workspace?.id],
  )

  const listQuery = useApiQuery(
    async () => {
      if (!workspace) return []
      return api.listContents({
        workspaceId: workspace.id,
        status: status === 'all' ? undefined : status,
        channel: channel === 'all' ? undefined : channel,
        format: format === 'all' ? undefined : format,
        q: debouncedQuery || undefined,
      })
    },
    [workspace?.id, status, channel, format, debouncedQuery],
  )

  const summary = useMemo(() => {
    const contents = allQuery.data ?? []
    return SUMMARY.map((item) => ({
      ...item,
      count: contents.filter((content) => content.status === item.status).length,
    }))
  }, [allQuery.data])

  const hasFilters = status !== 'all' || channel !== 'all' || format !== 'all' || debouncedQuery.length > 0

  const refreshAll = () => {
    listQuery.reload()
    allQuery.reload()
  }

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (content: Content) => {
    setEditing(content)
    setFormOpen(true)
  }

  const clearFilters = () => {
    setStatus('all')
    setChannel('all')
    setFormat('all')
    setSearchInput('')
    setDebouncedQuery('')
    setSearchParams({}, { replace: true })
  }

  const changeStatus = async (content: Content, nextStatus: ContentStatus) => {
    setBusyId(content.id)
    try {
      await api.updateContent(content.id, {
        status: nextStatus,
        publishedAt:
          nextStatus === 'published' ? content.publishedAt ?? new Date().toISOString() : null,
      })
      toast(`“${content.title}” ahora está en ${CONTENT_STATUS_META[nextStatus].label.toLowerCase()}.`)
      refreshAll()
    } catch (statusError) {
      toast(errorMessage(statusError), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const changeStage = async (content: Content, stage: ProductionStage | null) => {
    setBusyId(content.id)
    try {
      await api.updateContent(content.id, { productionStage: stage })
      toast(stage ? 'Etapa de producción actualizada.' : 'Se quitó la etapa de producción.')
      refreshAll()
    } catch (stageError) {
      toast(errorMessage(stageError), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeletingLoading(true)
    try {
      await api.deleteContent(deleting.id)
      toast('Contenido eliminado.')
      setDeleting(null)
      refreshAll()
    } catch (deleteError) {
      toast(errorMessage(deleteError), 'error')
    } finally {
      setDeletingLoading(false)
    }
  }

  if (!workspace) return null
  if (listQuery.loading && !listQuery.data) return <PageSkeleton />
  if (listQuery.error) return <ErrorState message={listQuery.error} onRetry={listQuery.reload} />

  const contents = listQuery.data ?? []
  const totalFiltered = contents.length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Biblioteca"
        title="Contenidos"
        description="Organizá cada pieza por canal, formato, estado y etapa. El pipeline completo en una sola vista."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="size-4" />}>
            Nuevo contenido
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        {summary.map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.status} className="flex items-center gap-4 p-4">
              <span className={cn('flex size-11 items-center justify-center rounded-2xl', item.iconClass)}>
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                  {item.label}
                </p>
                <p className="mt-0.5 font-display text-2xl font-bold leading-none tracking-[-0.03em] text-ink-950">
                  {allQuery.loading && !allQuery.data ? '—' : item.count}
                </p>
              </div>
              <span className={cn('h-8 w-1 rounded-full', item.barClass)} />
            </Card>
          )
        })}
      </section>

      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-ink-50 p-1">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatus(tab.value)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                    status === tab.value
                      ? 'bg-white text-ink-950 shadow-sm'
                      : 'text-ink-500 hover:text-ink-800',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-0 flex-1 lg:ml-auto lg:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Buscar por título…"
                className="pl-10"
                aria-label="Buscar contenidos"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-[190px]">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 z-10 size-3.5 -translate-y-1/2 text-ink-400" />
              <Select
                value={channel}
                onChange={(event) => setChannel(event.target.value as ContentChannel | 'all')}
                className="pl-8"
                aria-label="Filtrar por canal"
              >
                <option value="all">Todos los canales</option>
                {CHANNEL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-full sm:w-[190px]">
              <Select
                value={format}
                onChange={(event) => setFormat(event.target.value as ContentFormat | 'all')}
                aria-label="Filtrar por formato"
              >
                <option value="all">Todos los formatos</option>
                {FORMAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="ml-auto flex items-center justify-end gap-1 rounded-xl border border-ink-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setView('grid')}
                className={cn(
                  'flex h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition',
                  view === 'grid' ? 'bg-brand-50 text-brand-700' : 'text-ink-400 hover:text-ink-700',
                )}
                aria-pressed={view === 'grid'}
              >
                <Grid2X2 className="size-3.5" /> Grilla
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={cn(
                  'flex h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition',
                  view === 'list' ? 'bg-brand-50 text-brand-700' : 'text-ink-400 hover:text-ink-700',
                )}
                aria-pressed={view === 'list'}
              >
                <List className="size-3.5" /> Lista
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink-50 pt-3">
          <p className="text-xs text-ink-500">
            <span className="font-semibold text-ink-800">{totalFiltered}</span>{' '}
            {totalFiltered === 1 ? 'contenido' : 'contenidos'}
            {hasFilters ? ' con los filtros aplicados' : ' en total'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-brand-600 transition hover:text-brand-700"
            >
              Limpiar filtros
            </button>
          ) : null}
        </div>
      </Card>

      {listQuery.loading ? (
        <div className="h-1 overflow-hidden rounded-full bg-brand-100">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-500" />
        </div>
      ) : null}

      {contents.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="size-5" />}
          title={hasFilters ? 'No hay contenidos con esos filtros' : 'Tu biblioteca está lista para crecer'}
          description={
            hasFilters
              ? 'Probá con otro término de búsqueda o quitá algunos filtros.'
              : 'Creá tu primer contenido o promové una idea desde la sección Ideas.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <Button size="sm" onClick={openCreate} leftIcon={<Plus className="size-4" />}>
                Nuevo contenido
              </Button>
            )
          }
        />
      ) : view === 'grid' ? (
        <div className={cn('grid gap-4 sm:grid-cols-2 xl:grid-cols-3', busyId && 'opacity-80')}>
          {contents.map((content) => (
            <ContentCard
              key={content.id}
              content={content}
              onEdit={openEdit}
              onDelete={setDeleting}
              onChangeStatus={changeStatus}
              onChangeStage={changeStage}
            />
          ))}
        </div>
      ) : (
        <ContentTable
          contents={contents}
          onEdit={openEdit}
          onDelete={setDeleting}
          onChangeStatus={changeStatus}
          onChangeStage={changeStage}
        />
      )}

      <ContentFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        workspaceId={workspace.id}
        content={editing}
        onSaved={() => refreshAll()}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
        title="Eliminar contenido"
        description={`Se va a eliminar “${deleting?.title ?? ''}” de forma permanente. Esta acción no se puede deshacer.`}
        loading={deletingLoading}
      />
    </div>
  )
}
