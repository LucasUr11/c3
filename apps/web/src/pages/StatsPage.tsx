import { useMemo, useState } from 'react'
import {
  Activity,
  CalendarCheck,
  Send,
  Target,
  Timer,
} from 'lucide-react'
import {
  addWeeks,
  endOfWeek,
  format,
  startOfWeek,
  subWeeks,
} from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../api/client'
import type {
  Content,
  ContentChannel,
  ContentFormat,
  Idea,
  StatsPayload,
} from '../api/types'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Select } from '../components/ui/Form'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { EmptyState, ErrorState, PageSkeleton } from '../components/ui/States'
import { useWorkspace } from '../context/WorkspaceContext'
import { useApiQuery } from '../hooks/useApiQuery'
import {
  CHANNEL_COLORS,
  CHANNEL_OPTIONS,
  FORMAT_COLORS,
  FORMAT_OPTIONS,
  PERIOD_OPTIONS,
  STAGE_COLORS,
  STAGE_OPTIONS,
  type PeriodValue,
} from '../lib/constants'
import { cn, pluralize } from '../lib/utils'

interface StatsPageData {
  stats: StatsPayload
  contents: Content[]
  ideas: Idea[]
}

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #ece9f3',
  boxShadow: '0 18px 40px -24px rgba(25,21,38,0.35)',
  fontSize: 12,
  color: '#312a45',
}

function periodStart(period: PeriodValue): Date | null {
  if (period === 'all') return null
  const days = period === '30d' ? 30 : period === '90d' ? 90 : 365
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - days)
  return date
}

function contentReferenceDate(content: Content): Date {
  return new Date(content.publishedAt ?? content.scheduledAt ?? content.createdAt)
}

export function StatsPage() {
  const { workspace } = useWorkspace()
  const [period, setPeriod] = useState<PeriodValue>('90d')
  const [channel, setChannel] = useState<ContentChannel | 'all'>('all')
  const [formatFilter, setFormatFilter] = useState<ContentFormat | 'all'>('all')

  const query = useApiQuery<StatsPageData>(
    async () => {
      if (!workspace) throw new Error('No hay workspace activo.')
      const [stats, contents, ideas] = await Promise.all([
        api.getStats(workspace.id),
        api.listContents({ workspaceId: workspace.id }),
        api.listIdeas(workspace.id),
      ])
      return { stats, contents, ideas }
    },
    [workspace?.id],
  )

  const start = useMemo(() => periodStart(period), [period])

  const metrics = useMemo(() => {
    if (!query.data) return null
    const { contents, ideas, stats } = query.data

    const matches = (content: Content) =>
      (channel === 'all' || content.channel === channel) &&
      (formatFilter === 'all' || content.format === formatFilter) &&
      (start === null || contentReferenceDate(content) >= start)

    const filteredContents = contents.filter(matches)
    const publishedContents = filteredContents.filter((content) => content.status === 'published')
    const pendingContents = filteredContents.filter((content) => content.status === 'pending')

    const activeIdeas = ideas.filter(
      (idea) =>
        idea.status !== 'archived' &&
        (start === null || new Date(idea.createdAt) >= start),
    )
    const publishedContentIds = new Set(publishedContents.map((content) => content.id))
    const publishedIdeas = activeIdeas.filter(
      (idea) => idea.promotedContentId && publishedContentIds.has(idea.promotedContentId),
    ).length
    const ideaRate = activeIdeas.length > 0 ? Math.round((publishedIdeas / activeIdeas.length) * 100) : 0

    const weekCount = period === '30d' ? 4 : period === '90d' ? 12 : 8
    const firstWeek = startOfWeek(subWeeks(new Date(), weekCount - 1), { weekStartsOn: 1 })
    const weekly = Array.from({ length: weekCount }, (_, index) => {
      const weekStart = addWeeks(firstWeek, index)
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 })
      const count = publishedContents.filter((content) => {
        const date = new Date(content.publishedAt ?? content.updatedAt)
        return date >= weekStart && date <= weekEnd
      }).length
      return {
        label: format(weekStart, 'd MMM', { locale: es }),
        range: `${format(weekStart, "d 'de' MMM", { locale: es })} — ${format(weekEnd, "d 'de' MMM", { locale: es })}`,
        publicaciones: count,
      }
    })
    const activeWeeks = weekly.filter((week) => week.publicaciones > 0).length
    const consistency = weekCount > 0 ? Math.round((activeWeeks / weekCount) * 100) : 0

    const durations = publishedContents
      .filter((content) => content.publishedAt)
      .map((content) => {
        const created = new Date(content.createdAt).getTime()
        const published = new Date(content.publishedAt as string).getTime()
        return (published - created) / 86_400_000
      })
      .filter((days) => Number.isFinite(days) && days >= 0)
    const averageProduction =
      durations.length > 0
        ? durations.reduce((total, days) => total + days, 0) / durations.length
        : null

    const channelData = CHANNEL_OPTIONS.map((option) => ({
      key: option.value,
      label: option.label,
      value: filteredContents.filter((content) => content.channel === option.value).length,
    })).filter((item) => item.value > 0)

    const formatData = FORMAT_OPTIONS.map((option) => ({
      key: option.value,
      label: option.label,
      value: filteredContents.filter((content) => content.format === option.value).length,
    })).filter((item) => item.value > 0)

    const stageData = STAGE_OPTIONS.map((option) => ({
      key: option.value,
      label: option.label,
      value: pendingContents.filter((content) => content.productionStage === option.value).length,
    }))

    const funnel = [
      {
        label: 'Ideas capturadas',
        value: activeIdeas.length,
        description: 'Todo lo que entró al banco de ideas.',
      },
      {
        label: 'Ideas promovidas',
        value: activeIdeas.filter((idea) => idea.promotedContentId).length,
        description: 'Dieron el salto a un contenido.',
      },
      {
        label: 'En producción',
        value: pendingContents.length,
        description: 'Contenidos pendientes de publicar.',
      },
      {
        label: 'Publicadas',
        value: publishedContents.length,
        description: 'Llegaron al público en el período.',
      },
    ]

    return {
      filteredContents,
      publishedContents,
      pendingContents,
      activeIdeas,
      publishedIdeas,
      ideaRate,
      weekly,
      activeWeeks,
      weekCount,
      consistency,
      averageProduction,
      channelData,
      formatData,
      stageData,
      funnel,
      stats,
    }
  }, [query.data, channel, formatFilter, start, period])

  if (!workspace) return null
  if (query.loading && !query.data) return <PageSkeleton />
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />
  if (!metrics) return <PageSkeleton />

  const hasFilters = period !== '90d' || channel !== 'all' || formatFilter !== 'all'
  const hasContents = metrics.filteredContents.length > 0
  const maxFunnel = Math.max(...metrics.funnel.map((step) => step.value), 1)

  const clearFilters = () => {
    setPeriod('90d')
    setChannel('all')
    setFormatFilter('all')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Rendimiento"
        title="Estadísticas"
        description="Medí el pulso de tu producción: constancia, conversión de ideas y dónde se acumula el trabajo."
        actions={
          hasFilters ? (
            <Button variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </Button>
          ) : null
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="grid flex-1 gap-2 sm:grid-cols-3">
            <Select
              value={period}
              onChange={(event) => setPeriod(event.target.value as PeriodValue)}
              aria-label="Filtrar por período"
            >
              {PERIOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select
              value={channel}
              onChange={(event) => setChannel(event.target.value as ContentChannel | 'all')}
              aria-label="Filtrar por canal"
            >
              <option value="all">Todos los canales</option>
              {CHANNEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select
              value={formatFilter}
              onChange={(event) => setFormatFilter(event.target.value as ContentFormat | 'all')}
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
          <p className="text-[11px] leading-5 text-ink-400 lg:max-w-[280px] lg:text-right">
            Histórico del workspace: {metrics.stats.counts.totalContents} contenidos ·{' '}
            {metrics.stats.counts.ideas} ideas · {metrics.stats.counts.pendingTasks ?? 0} tareas
            pendientes.
          </p>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Publicaciones"
          value={metrics.publishedContents.length}
          hint={`${metrics.filteredContents.length} ${pluralize(metrics.filteredContents.length, 'contenido', 'contenidos')} en el período`}
          icon={<Send className="size-5" />}
          accent="violet"
          trend={metrics.publishedContents.length > 0 ? 'up' : 'flat'}
        />
        <StatCard
          label="Tasa de ideas publicadas"
          value={`${metrics.ideaRate}%`}
          hint={`${metrics.publishedIdeas} de ${metrics.activeIdeas.length} ${pluralize(metrics.activeIdeas.length, 'idea', 'ideas')} del período`}
          icon={<Target className="size-5" />}
          accent="emerald"
        />
        <StatCard
          label="Constancia semanal"
          value={`${metrics.consistency}%`}
          hint={`${metrics.activeWeeks} de ${metrics.weekCount} semanas con publicaciones`}
          icon={<CalendarCheck className="size-5" />}
          accent="coral"
        />
        <StatCard
          label="Tiempo de producción"
          value={metrics.averageProduction === null ? '—' : `${metrics.averageProduction.toFixed(1)} d`}
          hint={
            metrics.averageProduction === null
              ? 'Sin publicaciones con fecha registrada'
              : 'Promedio de creación a publicación'
          }
          icon={<Timer className="size-5" />}
          accent="amber"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader
            title="Constancia semanal"
            subtitle={`Publicaciones por semana · ${period === '30d' ? 'últimas 4' : period === '90d' ? 'últimas 12' : 'últimas 8'} semanas`}
            action={
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold text-brand-700">
                {metrics.consistency}% activo
              </span>
            }
          />
          <div className="h-[290px] px-2 pb-4 pt-5 sm:px-4">
            {metrics.publishedContents.length === 0 ? (
              <EmptyState
                icon={<Activity className="size-5" />}
                title="Todavía no hay publicaciones"
                description="Cuando publiques contenidos vas a ver acá tu constancia semana a semana."
                className="h-full border-0 bg-transparent py-8"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.weekly}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="weeklyGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#c3adff" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 6" vertical={false} stroke="#ece9f3" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#948da7', fontSize: 10, fontWeight: 600 }}
                    dy={6}
                    interval={metrics.weekCount > 8 ? 1 : 0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#b8b2c6', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(139,92,246,0.05)' }}
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ fontWeight: 700, color: '#191526', marginBottom: 4 }}
                    formatter={(value) => [`${value} publicaciones`, '']}
                  />
                  <Bar
                    dataKey="publicaciones"
                    name="Publicaciones"
                    fill="url(#weeklyGradient)"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={32}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Embudo de idea a publicación"
            subtitle="Cómo avanza el trabajo desde la captura hasta el lanzamiento"
          />
          <div className="space-y-3 p-5 sm:p-6">
            {metrics.funnel.map((step, index) => {
              const width = Math.max(6, Math.round((step.value / maxFunnel) * 100))
              const shades = ['bg-brand-500', 'bg-brand-400', 'bg-coral-400', 'bg-emerald-500']
              return (
                <div key={step.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs font-semibold text-ink-700">{step.label}</span>
                    <span className="font-display text-lg font-bold leading-none text-ink-950">
                      {step.value}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-100">
                    <div
                      className={cn('h-full rounded-full transition-all duration-500', shades[index])}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] leading-4 text-ink-400">{step.description}</p>
                </div>
              )
            })}
            <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
              <p className="text-[11px] leading-5 text-ink-500">
                <span className="font-semibold text-ink-800">{metrics.ideaRate}%</span> de las ideas
                capturadas en el período llegaron a publicarse.
              </p>
            </div>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Distribución por canal" subtitle="Contenidos filtrados" />
          <div className="h-[210px] px-3 pt-2">
            {!hasContents ? (
              <EmptyState
                icon={<Activity className="size-5" />}
                title="Sin datos"
                description="No hay contenidos para estos filtros."
                className="h-full border-0 bg-transparent py-6"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.channelData}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={4}
                    cornerRadius={6}
                    strokeWidth={0}
                    isAnimationActive={false}
                  >
                    {metrics.channelData.map((entry) => (
                      <Cell key={entry.key} fill={CHANNEL_COLORS[entry.key as ContentChannel]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="space-y-1.5 px-5 pb-5">
            {metrics.channelData.map((entry) => (
              <div key={entry.key} className="flex items-center gap-2 text-xs">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: CHANNEL_COLORS[entry.key as ContentChannel] }}
                />
                <span className="flex-1 text-ink-500">{entry.label}</span>
                <span className="font-semibold text-ink-800">{entry.value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Distribución por formato" subtitle="Qué formatos usás más" />
          <div className="h-[250px] px-2 pb-4 pt-5">
            {!hasContents ? (
              <EmptyState
                icon={<Activity className="size-5" />}
                title="Sin datos"
                description="No hay contenidos para estos filtros."
                className="h-full border-0 bg-transparent py-6"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.formatData}
                  layout="vertical"
                  margin={{ top: 0, right: 24, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="4 6" horizontal={false} stroke="#ece9f3" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#b8b2c6', fontSize: 10 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={82}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#756d8a', fontSize: 10, fontWeight: 600 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(139,92,246,0.04)' }}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar dataKey="value" name="Contenidos" radius={[0, 6, 6, 0]} maxBarSize={20} isAnimationActive={false}>
                    {metrics.formatData.map((entry) => (
                      <Cell key={entry.key} fill={FORMAT_COLORS[entry.key as ContentFormat]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Trabajo por etapa"
            subtitle="Contenidos pendientes acumulados"
          />
          <div className="h-[250px] px-2 pb-4 pt-5">
            {metrics.pendingContents.length === 0 ? (
              <EmptyState
                icon={<Activity className="size-5" />}
                title="Sin trabajo pendiente"
                description="No hay contenidos en producción con estos filtros."
                className="h-full border-0 bg-transparent py-6"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.stageData}
                  layout="vertical"
                  margin={{ top: 0, right: 24, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="4 6" horizontal={false} stroke="#ece9f3" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#b8b2c6', fontSize: 10 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={70}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#756d8a', fontSize: 10, fontWeight: 600 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(139,92,246,0.04)' }}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar dataKey="value" name="Contenidos" radius={[0, 6, 6, 0]} maxBarSize={20} isAnimationActive={false}>
                    {metrics.stageData.map((entry) => (
                      <Cell key={entry.key} fill={STAGE_COLORS[entry.key]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </section>
    </div>
  )
}
