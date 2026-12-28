import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns'
import { es } from 'date-fns/locale'
import {
  BellRing,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe2,
  ListChecks,
  Plus,
  Rows3,
  Trash2,
} from 'lucide-react'
import { api, errorMessage } from '../api/client'
import type { CalendarTask, Content, ContentChannel, ContentStatus } from '../api/types'
import { ScheduleContentModal } from '../components/calendar/ScheduleContentModal'
import { TaskFormModal } from '../components/calendar/TaskFormModal'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Select } from '../components/ui/Form'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState, ErrorState, PageSkeleton } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useWorkspace } from '../context/WorkspaceContext'
import { useApiQuery } from '../hooks/useApiQuery'
import {
  CHANNEL_COLORS,
  CHANNEL_META,
  CHANNEL_OPTIONS,
  CONTENT_STATUS_META,
  CONTENT_STATUS_OPTIONS,
} from '../lib/constants'
import { cn, dateKey, formatDateTime, formatTime, weekdayLabels } from '../lib/utils'

type CalendarView = 'month' | 'week' | 'list'

interface CalendarEvent {
  id: string
  kind: 'content' | 'task'
  title: string
  date: string
  content?: Content
  task?: CalendarTask
}

const VIEW_OPTIONS: Array<{ value: CalendarView; label: string }> = [
  { value: 'month', label: 'Mes' },
  { value: 'week', label: 'Semana' },
  { value: 'list', label: 'Lista' },
]

function buildEvents(contents: Content[], tasks: CalendarTask[]): CalendarEvent[] {
  const events: CalendarEvent[] = []
  for (const content of contents) {
    if (!content.scheduledAt) continue
    events.push({
      id: `content-${content.id}`,
      kind: 'content',
      title: content.title,
      date: content.scheduledAt,
      content,
    })
  }
  for (const task of tasks) {
    events.push({
      id: `task-${task.id}`,
      kind: 'task',
      title: task.title,
      date: task.dueAt,
      task,
    })
  }
  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
}

function EventChip({
  event,
  timezone,
  compact = false,
  onToggleTask,
  busy,
}: {
  event: CalendarEvent
  timezone: string
  compact?: boolean
  onToggleTask: (task: CalendarTask) => void
  busy: boolean
}) {
  if (event.kind === 'content' && event.content) {
    const content = event.content
    return (
      <Link
        to={`/contents?q=${encodeURIComponent(content.title)}`}
        className={cn(
          'group flex items-start gap-1.5 rounded-lg border border-transparent bg-white/90 px-1.5 py-1 text-left transition hover:border-brand-200 hover:bg-white',
          compact ? 'text-[10px]' : 'text-[11px]',
        )}
        title={`${formatTime(event.date, timezone)} · ${content.title}`}
      >
        <span
          className="mt-1 size-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: CHANNEL_COLORS[content.channel] }}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-ink-800">{content.title}</span>
          <span className="block truncate text-[10px] text-ink-400">
            {formatTime(event.date, timezone)} · {CHANNEL_META[content.channel].label}
          </span>
        </span>
      </Link>
    )
  }

  const task = event.task
  if (!task) return null

  return (
    <div
      className={cn(
        'flex items-start gap-1.5 rounded-lg border px-1.5 py-1',
        task.completed
          ? 'border-ink-100 bg-ink-50/80'
          : 'border-amber-100 bg-amber-50/80',
        busy && 'opacity-60',
      )}
      title={task.title}
    >
      <button
        type="button"
        onClick={() => onToggleTask(task)}
        disabled={busy}
        className={cn(
          'mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded border transition',
          task.completed
            ? 'border-emerald-400 bg-emerald-400 text-white'
            : 'border-amber-400 bg-white text-transparent hover:text-amber-500',
        )}
        aria-label={task.completed ? 'Marcar tarea como pendiente' : 'Completar tarea'}
      >
        <Check className="size-2.5" strokeWidth={3} />
      </button>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block truncate font-semibold text-ink-800',
            compact ? 'text-[10px]' : 'text-[11px]',
            task.completed && 'text-ink-400 line-through',
          )}
        >
          {task.title}
        </span>
        <span className="block truncate text-[10px] text-ink-400">
          {formatTime(task.dueAt, timezone)} · Deber
        </span>
      </span>
    </div>
  )
}

export function CalendarPage() {
  const { workspace } = useWorkspace()
  const { toast } = useToast()
  const [view, setView] = useState<CalendarView>('month')
  const [anchor, setAnchor] = useState(new Date())
  const [channel, setChannel] = useState<ContentChannel | 'all'>('all')
  const [status, setStatus] = useState<ContentStatus | 'all'>('all')
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false)
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null)
  const [deletingTask, setDeletingTask] = useState<CalendarTask | null>(null)
  const [deletingLoading, setDeletingLoading] = useState(false)

  const calendarQuery = useApiQuery(
    async () => {
      if (!workspace) throw new Error('No hay workspace activo.')
      return api.getCalendar(workspace.id)
    },
    [workspace?.id],
  )

  const contentsQuery = useApiQuery(
    async () => {
      if (!workspace) return []
      return api.listContents({ workspaceId: workspace.id })
    },
    [workspace?.id],
  )

  const filteredContents = useMemo(() => {
    const contents = calendarQuery.data?.scheduledContents ?? []
    return contents.filter(
      (content) =>
        (channel === 'all' || content.channel === channel) &&
        (status === 'all' || content.status === status),
    )
  }, [calendarQuery.data, channel, status])

  const filteredTasks = useMemo(() => {
    const tasks = calendarQuery.data?.tasks ?? []
    if (channel === 'all' && status === 'all') return tasks
    return tasks.filter((task) => {
      if (!task.content) return false
      return (
        (channel === 'all' || task.content.channel === channel) &&
        (status === 'all' || task.content.status === status)
      )
    })
  }, [calendarQuery.data, channel, status])

  const events = useMemo(
    () => buildEvents(filteredContents, filteredTasks),
    [filteredContents, filteredTasks],
  )

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const event of events) {
      const key = dateKey(event.date)
      const list = map.get(key) ?? []
      list.push(event)
      map.set(key, list)
    }
    return map
  }, [events])

  const summary = useMemo(() => {
    const now = Date.now()
    const scheduled = calendarQuery.data?.scheduledContents ?? []
    const tasks = calendarQuery.data?.tasks ?? []
    return {
      upcoming: scheduled.filter(
        (content) => content.scheduledAt && new Date(content.scheduledAt).getTime() >= now,
      ).length,
      pendingTasks: tasks.filter((task) => !task.completed).length,
      reminders: tasks.filter((task) => !task.completed && task.reminderMinutesBefore !== null).length,
    }
  }, [calendarQuery.data])

  const upcomingTasks = useMemo(() => {
    const tasks = calendarQuery.data?.tasks ?? []
    return [...tasks].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
    })
  }, [calendarQuery.data])

  const upcomingPublications = useMemo(() => {
    const now = Date.now()
    return (calendarQuery.data?.scheduledContents ?? [])
      .filter((content) => content.scheduledAt && new Date(content.scheduledAt).getTime() >= now)
      .sort(
        (a, b) =>
          new Date(a.scheduledAt ?? 0).getTime() - new Date(b.scheduledAt ?? 0).getTime(),
      )
      .slice(0, 3)
  }, [calendarQuery.data])

  const toggleTask = async (task: CalendarTask) => {
    setBusyTaskId(task.id)
    try {
      await api.updateTask(task.id, { completed: !task.completed })
      toast(task.completed ? 'Tarea vuelta a pendiente.' : 'Tarea completada.')
      calendarQuery.reload()
    } catch (taskError) {
      toast(errorMessage(taskError), 'error')
    } finally {
      setBusyTaskId(null)
    }
  }

  const confirmDeleteTask = async () => {
    if (!deletingTask) return
    setDeletingLoading(true)
    try {
      await api.deleteTask(deletingTask.id)
      toast('Tarea eliminada.')
      setDeletingTask(null)
      calendarQuery.reload()
    } catch (deleteError) {
      toast(errorMessage(deleteError), 'error')
    } finally {
      setDeletingLoading(false)
    }
  }

  const move = (direction: -1 | 1) => {
    if (view === 'week') {
      setAnchor((current) => (direction === 1 ? addWeeks(current, 1) : subWeeks(current, 1)))
    } else {
      setAnchor((current) => (direction === 1 ? addMonths(current, 1) : subMonths(current, 1)))
    }
  }

  if (!workspace) return null
  if (calendarQuery.loading && !calendarQuery.data) return <PageSkeleton />
  if (calendarQuery.error) return <ErrorState message={calendarQuery.error} onRetry={calendarQuery.reload} />

  const timezone = workspace.timezone
  const monthTitleRaw = format(anchor, "MMMM 'de' yyyy", { locale: es })
  const monthTitle = monthTitleRaw.charAt(0).toUpperCase() + monthTitleRaw.slice(1)
  const weekStart = startOfWeek(anchor, { weekStartsOn: 1 })
  const weekEnd = addDays(weekStart, 6)
  const weekTitleRaw = `${format(weekStart, "d 'de' MMM", { locale: es })} — ${format(weekEnd, "d 'de' MMM yyyy", { locale: es })}`
  const weekTitle = weekTitleRaw.charAt(0).toUpperCase() + weekTitleRaw.slice(1)

  const monthStart = startOfMonth(anchor)
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 })
  const monthDays = eachDayOfInterval({ start: gridStart, end: gridEnd })
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agenda editorial"
        title="Calendario"
        description="Publicaciones, tareas y recordatorios en una misma línea de tiempo. Coordiná la producción sin perder el ritmo."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setTaskModalOpen(true)}
              leftIcon={<Plus className="size-4" />}
            >
              Nueva tarea
            </Button>
            <Button
              onClick={() => setScheduleModalOpen(true)}
              leftIcon={<CalendarClock className="size-4" />}
            >
              Programar contenido
            </Button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-4">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <CalendarDays className="size-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              Próximas publicaciones
            </p>
            <p className="mt-0.5 font-display text-2xl font-bold leading-none text-ink-950">
              {summary.upcoming}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-4">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ListChecks className="size-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              Tareas pendientes
            </p>
            <p className="mt-0.5 font-display text-2xl font-bold leading-none text-ink-950">
              {summary.pendingTasks}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-4">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-coral-50 text-coral-500">
            <BellRing className="size-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
              Recordatorios activos
            </p>
            <p className="mt-0.5 font-display text-2xl font-bold leading-none text-ink-950">
              {summary.reminders}
            </p>
          </div>
        </Card>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(-1)}
                  className="flex size-8 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50"
                  aria-label={view === 'week' ? 'Semana anterior' : 'Mes anterior'}
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(1)}
                  className="flex size-8 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50"
                  aria-label={view === 'week' ? 'Semana siguiente' : 'Mes siguiente'}
                >
                  <ChevronRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAnchor(new Date())}
                  className="ml-1 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-600 transition hover:bg-ink-50"
                >
                  Hoy
                </button>
              </div>
              <h2 className="min-w-0 flex-1 truncate text-center text-sm font-semibold text-ink-900 sm:text-base">
                {view === 'week' ? weekTitle : view === 'month' ? monthTitle : 'Agenda cronológica'}
              </h2>
              <div className="flex items-center gap-1 rounded-xl bg-ink-50 p-1">
                {VIEW_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setView(option.value)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
                      view === option.value
                        ? 'bg-white text-ink-950 shadow-sm'
                        : 'text-ink-500 hover:text-ink-800',
                    )}
                  >
                    {option.value === 'list' ? <Rows3 className="size-3.5" /> : null}
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-full sm:w-[195px]">
                <Select
                  value={channel}
                  onChange={(event) => setChannel(event.target.value as ContentChannel | 'all')}
                  controlSize="sm"
                  className="h-9"
                  aria-label="Filtrar por plataforma"
                >
                  <option value="all">Todas las plataformas</option>
                  {CHANNEL_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="w-full sm:w-[180px]">
                <Select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as ContentStatus | 'all')}
                  controlSize="sm"
                  className="h-9"
                  aria-label="Filtrar por estado"
                >
                  <option value="all">Todos los estados</option>
                  {CONTENT_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ink-100 bg-ink-50 px-2.5 py-1 text-[10px] font-semibold text-ink-500">
                <Globe2 className="size-3" />
                {timezone.replaceAll('_', ' ')}
              </span>
            </div>
          </div>

          {calendarQuery.loading ? (
            <div className="h-1 overflow-hidden bg-brand-100">
              <div className="h-full w-1/2 animate-pulse bg-brand-500" />
            </div>
          ) : null}

          {view === 'month' ? (
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-7 border-b border-ink-100 bg-ink-50/50">
                  {weekdayLabels().map((label) => (
                    <div
                      key={label}
                      className="px-2 py-2 text-center text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400"
                    >
                      {label}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {monthDays.map((day) => {
                    const key = dateKey(day)
                    const dayEvents = eventsByDay.get(key) ?? []
                    const isToday = isSameDay(day, new Date())
                    const inMonth = isSameMonth(day, anchor)
                    return (
                      <div
                        key={key}
                        className={cn(
                          'min-h-[112px] border-b border-r border-ink-50 p-1.5 transition hover:bg-brand-50/20',
                          !inMonth && 'bg-ink-50/30',
                        )}
                      >
                        <div className="mb-1 flex items-center justify-between px-0.5">
                          <span
                            className={cn(
                              'flex size-6 items-center justify-center rounded-full text-[11px] font-semibold',
                              isToday
                                ? 'bg-brand-600 text-white'
                                : inMonth
                                  ? 'text-ink-700'
                                  : 'text-ink-300',
                            )}
                          >
                            {format(day, 'd')}
                          </span>
                          {dayEvents.length > 0 ? (
                            <span className="text-[9px] font-semibold text-ink-300">
                              {dayEvents.length}
                            </span>
                          ) : null}
                        </div>
                        <div className="space-y-1">
                          {dayEvents.slice(0, 2).map((event) => (
                            <EventChip
                              key={event.id}
                              event={event}
                              timezone={timezone}
                              compact
                              onToggleTask={(task) => void toggleTask(task)}
                              busy={busyTaskId === event.task?.id}
                            />
                          ))}
                          {dayEvents.length > 2 ? (
                            <p className="px-1.5 text-[9px] font-semibold text-ink-400">
                              +{dayEvents.length - 2} más
                            </p>
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {view === 'week' ? (
            <div className="overflow-x-auto">
              <div className="grid min-w-[900px] grid-cols-7">
                {weekDays.map((day) => {
                  const key = dateKey(day)
                  const dayEvents = eventsByDay.get(key) ?? []
                  const isToday = isSameDay(day, new Date())
                  return (
                    <div key={key} className="min-h-[360px] border-r border-ink-50 last:border-r-0">
                      <div
                        className={cn(
                          'border-b border-ink-100 px-2 py-3 text-center',
                          isToday ? 'bg-brand-50/60' : 'bg-ink-50/30',
                        )}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                          {format(day, 'EEE', { locale: es })}
                        </p>
                        <p
                          className={cn(
                            'mx-auto mt-1 flex size-7 items-center justify-center rounded-full text-sm font-bold',
                            isToday ? 'bg-brand-600 text-white' : 'text-ink-800',
                          )}
                        >
                          {format(day, 'd')}
                        </p>
                      </div>
                      <div className="space-y-1 p-1.5">
                        {dayEvents.map((event) => (
                          <EventChip
                            key={event.id}
                            event={event}
                            timezone={timezone}
                            onToggleTask={(task) => void toggleTask(task)}
                            busy={busyTaskId === event.task?.id}
                          />
                        ))}
                        {dayEvents.length === 0 ? (
                          <p className="px-1 py-4 text-center text-[10px] text-ink-300">Sin eventos</p>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          {view === 'list' ? (
            <div className="p-4 sm:p-5">
              {events.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays className="size-5" />}
                  title="No hay eventos con estos filtros"
                  description="Programá un contenido o creá una tarea para empezar a llenar la agenda."
                  className="border-0 bg-transparent py-10"
                  action={
                    <Button size="sm" variant="secondary" onClick={() => setTaskModalOpen(true)}>
                      Crear tarea
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-5">
                  {Array.from(eventsByDay.entries()).map(([key, dayEvents]) => (
                    <div key={key} className="flex gap-3">
                      <div className="w-14 shrink-0 pt-0.5 text-right">
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                          {format(new Date(`${key}T12:00:00`), 'MMM', { locale: es })}
                        </p>
                        <p className="font-display text-xl font-bold leading-tight text-ink-900">
                          {format(new Date(`${key}T12:00:00`), 'd')}
                        </p>
                        <p className="text-[10px] text-ink-400">
                          {format(new Date(`${key}T12:00:00`), 'EEE', { locale: es })}
                        </p>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5 border-l border-ink-100 pl-3">
                        {dayEvents.map((event) => (
                          <div key={event.id} className="flex items-center gap-2">
                            <span className="w-10 shrink-0 text-[10px] font-semibold text-ink-400">
                              {formatTime(event.date, timezone)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <EventChip
                                event={event}
                                timezone={timezone}
                                onToggleTask={(task) => void toggleTask(task)}
                                busy={busyTaskId === event.task?.id}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Próximos deberes"
              subtitle={`${upcomingTasks.filter((task) => !task.completed).length} pendientes`}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setTaskModalOpen(true)}
                  leftIcon={<Plus className="size-3.5" />}
                >
                  Nueva
                </Button>
              }
            />
            <div className="mt-4 space-y-2 px-4 pb-4 sm:px-5">
              {upcomingTasks.length === 0 ? (
                <EmptyState
                  icon={<ListChecks className="size-5" />}
                  title="Sin deberes por ahora"
                  description="Creá una tarea para no perder de vista la producción."
                  className="border-0 bg-transparent py-8"
                />
              ) : (
                upcomingTasks.slice(0, 7).map((task) => (
                  <div
                    key={task.id}
                    data-task-id={task.id}
                    className={cn(
                      'group flex items-start gap-2.5 rounded-xl border border-ink-100 p-2.5 transition hover:border-brand-200',
                      task.completed && 'bg-ink-50/50',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => void toggleTask(task)}
                      disabled={busyTaskId === task.id}
                      className={cn(
                        'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition',
                        task.completed
                          ? 'border-emerald-400 bg-emerald-400 text-white'
                          : 'border-ink-300 bg-white text-transparent hover:border-brand-400 hover:text-brand-400',
                      )}
                      aria-label={task.completed ? 'Marcar como pendiente' : 'Completar tarea'}
                    >
                      <Check className="size-3" strokeWidth={3} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'text-xs font-semibold leading-4 text-ink-800',
                          task.completed && 'text-ink-400 line-through',
                        )}
                      >
                        {task.title}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-ink-400">
                        <Clock3 className="size-3" />
                        {formatDateTime(task.dueAt, timezone)}
                      </p>
                      {task.content ? (
                        <p className="mt-0.5 truncate text-[10px] text-brand-500">
                          {task.content.title}
                        </p>
                      ) : null}
                      {task.reminderMinutesBefore !== null ? (
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-coral-500">
                          <BellRing className="size-3" />
                          Recordatorio {task.reminderMinutesBefore >= 1440
                            ? `${task.reminderMinutesBefore / 1440} día(s) antes`
                            : `${task.reminderMinutesBefore} min antes`}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeletingTask(task)}
                      className="rounded-lg p-1 text-ink-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                      aria-label="Eliminar tarea"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Próximas publicaciones" subtitle="Lo que viene en el calendario" />
            <div className="mt-3 space-y-2 px-4 pb-4 sm:px-5">
              {upcomingPublications.length === 0 ? (
                <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/40 px-3 py-5 text-center text-[11px] leading-5 text-ink-400">
                  No hay contenido programado. Elegí una pieza y asignale una fecha.
                </p>
              ) : (
                upcomingPublications.map((content) => (
                  <Link
                    key={content.id}
                    to={`/contents?q=${encodeURIComponent(content.title)}`}
                    className="flex items-start gap-2.5 rounded-xl border border-ink-100 p-2.5 transition hover:border-brand-200 hover:bg-brand-50/30"
                  >
                    <span
                      className="mt-1 size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: CHANNEL_COLORS[content.channel] }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink-800">{content.title}</p>
                      <p className="mt-0.5 text-[10px] text-ink-400">
                        {formatDateTime(content.scheduledAt, timezone)}
                      </p>
                    </div>
                    <span className="rounded-full bg-ink-50 px-1.5 py-0.5 text-[9px] font-semibold text-ink-500">
                      {CONTENT_STATUS_META[content.status].label}
                    </span>
                  </Link>
                ))
              )}
              <Button
                variant="soft"
                size="sm"
                className="mt-1 w-full"
                onClick={() => setScheduleModalOpen(true)}
                leftIcon={<CalendarClock className="size-4" />}
              >
                Programar contenido
              </Button>
            </div>
          </Card>

          <Card className="border-brand-100 bg-brand-50/50 p-4">
            <div className="flex items-start gap-2.5">
              <Globe2 className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <div>
                <p className="text-xs font-semibold text-ink-800">Zona horaria del workspace</p>
                <p className="mt-0.5 text-[11px] leading-5 text-ink-500">
                  {timezone.replaceAll('_', ' ')}. Las fechas del calendario se muestran en esta
                  zona.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {events.length === 0 && view !== 'list' ? (
        <div className="rounded-2xl border border-dashed border-ink-200 bg-white/60 px-4 py-3 text-center text-xs text-ink-400">
          No hay publicaciones ni tareas para este período con los filtros elegidos.
        </div>
      ) : null}

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        workspaceId={workspace.id}
        contents={contentsQuery.data ?? []}
        onCreated={() => calendarQuery.reload()}
      />

      <ScheduleContentModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        contents={contentsQuery.data ?? []}
        onScheduled={() => {
          calendarQuery.reload()
          contentsQuery.reload()
        }}
      />

      <ConfirmDialog
        open={deletingTask !== null}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => void confirmDeleteTask()}
        title="Eliminar tarea"
        description={`Se va a eliminar “${deletingTask?.title ?? ''}” del calendario. Esta acción no se puede deshacer.`}
        loading={deletingLoading}
      />
    </div>
  )
}
