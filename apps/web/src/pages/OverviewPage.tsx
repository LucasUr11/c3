import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Lightbulb,
  Library,
  Plus,
  Sparkles,
} from 'lucide-react'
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
import { format, startOfMonth, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { api } from '../api/client'
import type { Content, ContentStatus, StatsPayload } from '../api/types'
import { useWorkspace } from '../context/WorkspaceContext'
import { useApiQuery } from '../hooks/useApiQuery'
import { CONTENT_STATUS_META, STATUS_COLORS } from '../lib/constants'
import { formatDate } from '../lib/utils'
import { ContentFormModal } from '../components/contents/ContentFormModal'
import { ChannelBadge, ContentStatusBadge, FormatBadge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState, ErrorState, PageSkeleton } from '../components/ui/States'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'

interface OverviewData {
  stats: StatsPayload
  contents: Content[]
}

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #ece9f3',
  boxShadow: '0 18px 40px -24px rgba(25,21,38,0.35)',
  fontSize: 12,
  color: '#312a45',
}

function buildRhythm(contents: Content[]) {
  const now = new Date()
  const months = Array.from({ length: 6 }, (_, index) => subMonths(startOfMonth(now), 5 - index))
  return months.map((month) => {
    const key = format(month, 'yyyy-MM')
    const published = contents.filter((content) => {
      if (content.status !== 'published') return false
      const date = content.publishedAt ?? content.updatedAt
      return format(new Date(date), 'yyyy-MM') === key
    }).length
    const created = contents.filter(
      (content) => format(new Date(content.createdAt), 'yyyy-MM') === key,
    ).length
    return {
      label: format(month, 'MMM', { locale: es }),
      publicados: published,
      creados: created,
    }
  })
}

export function OverviewPage() {
  const { workspace } = useWorkspace()
  const [contentModalOpen, setContentModalOpen] = useState(false)

  const query = useApiQuery<OverviewData>(
    async () => {
      if (!workspace) throw new Error('No hay workspace activo.')
      const [stats, contents] = await Promise.all([
        api.getStats(workspace.id),
        api.listContents({ workspaceId: workspace.id }),
      ])
      return { stats, contents }
    },
    [workspace?.id],
  )

  if (query.loading && !query.data) return <PageSkeleton />
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />

  const data = query.data
  if (!data) return <PageSkeleton />

  const { stats, contents } = data
  const rhythm = buildRhythm(contents)
  const statusData = (Object.keys(CONTENT_STATUS_META) as ContentStatus[]).map((status) => ({
    status,
    name: CONTENT_STATUS_META[status].label,
    value: contents.filter((content) => content.status === status).length,
  }))
  const recent = [...contents]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6)
  const totalContents = stats.counts.totalContents
  const maxRhythm = Math.max(...rhythm.map((item) => Math.max(item.publicados, item.creados)), 4)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content Command Center"
        title={`Buen día, ${workspace?.name ?? 'Studio Creativo'}`}
        description="Una lectura rápida del pulso de tu contenido: qué hay en el horno, qué se publicó y hacia dónde va el próximo lanzamiento."
        actions={
          <>
            <ButtonLink to="/contents" variant="secondary" size="md" leftIcon={<Library className="size-4" />}>
              Ver contenidos
            </ButtonLink>
            <Button onClick={() => setContentModalOpen(true)} leftIcon={<Plus className="size-4" />}>
              Nuevo contenido
            </Button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Ideas"
          value={stats.counts.ideas}
          hint="Ideas activas en el banco"
          icon={<Lightbulb className="size-5" />}
          accent="violet"
        />
        <StatCard
          label="Pendientes"
          value={stats.counts.pendingContents}
          hint="En producción o por publicar"
          icon={<Clock3 className="size-5" />}
          accent="amber"
        />
        <StatCard
          label="Total contenidos"
          value={totalContents}
          hint={`${stats.counts.pendingTasks ?? 0} tareas pendientes en agenda`}
          icon={<Library className="size-5" />}
          accent="coral"
        />
        <StatCard
          label="Publicados"
          value={stats.counts.publishedContents}
          hint={
            totalContents > 0
              ? `${Math.round((stats.counts.publishedContents / totalContents) * 100)}% del pipeline`
              : 'Aún no hay publicaciones'
          }
          icon={<CheckCircle2 className="size-5" />}
          accent="emerald"
          trend={stats.counts.publishedContents > 0 ? 'up' : 'flat'}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Ritmo de publicación"
            subtitle="Publicados vs. contenidos nuevos · últimos 6 meses"
            action={
              <span className="flex items-center gap-3 text-[10px] font-semibold text-ink-500">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-brand-500" /> Publicados
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-ink-200" /> Nuevos
                </span>
              </span>
            }
          />
          <div className="h-[300px] px-2 pb-4 pt-4 sm:px-4">
            {contents.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="size-5" />}
                title="Todavía no hay ritmo para mostrar"
                description="Cuando cargues contenidos vas a ver acá cómo se mueve tu producción mes a mes."
                className="h-full border-0 bg-transparent py-8"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rhythm} barGap={6} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 6" vertical={false} stroke="#ece9f3" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#948da7', fontSize: 11, fontWeight: 600 }}
                    dy={6}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, maxRhythm + 2]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#b8b2c6', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(139,92,246,0.05)' }}
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ fontWeight: 700, color: '#191526', marginBottom: 4 }}
                  />
                  <Bar
                    dataKey="publicados"
                    name="Publicados"
                    fill="#8b5cf6"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="creados"
                    name="Nuevos contenidos"
                    fill="#ece9f3"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Distribución por estado"
            subtitle={`${totalContents} contenidos en el pipeline`}
          />
          <div className="relative h-[235px] px-4">
            {totalContents === 0 ? (
              <EmptyState
                icon={<Library className="size-5" />}
                title="Pipeline vacío"
                description="Creá tu primer contenido para ver la distribución."
                className="h-full border-0 bg-transparent py-8"
              />
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={4}
                      cornerRadius={7}
                      strokeWidth={0}
                      isAnimationActive={false}
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
                  <span className="font-display text-3xl font-bold leading-none tracking-[-0.04em] text-ink-950">
                    {totalContents}
                  </span>
                  <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">
                    Total
                  </span>
                </div>
              </>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 px-5 pb-5 pt-1">
            {statusData.map((entry) => (
              <div key={entry.status} className="rounded-xl bg-ink-50/70 px-2.5 py-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[entry.status] }}
                  />
                  <span className="text-[10px] font-semibold text-ink-500">{entry.name}</span>
                </div>
                <p className="mt-1 text-lg font-bold leading-none text-ink-900">{entry.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <Card>
        <CardHeader
          title="Contenidos recientes"
          subtitle="Lo último que se movió en tu espacio"
          action={
            <ButtonLink to="/contents" variant="ghost" size="sm" className="gap-1">
              Ver todos <ArrowRight className="size-3.5" />
            </ButtonLink>
          }
        />
        {recent.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              icon={<Plus className="size-5" />}
              title="Todavía no hay contenidos"
              description="Creá una pieza o promové una idea para empezar a poblar el pipeline."
              action={
                <Button size="sm" onClick={() => setContentModalOpen(true)} leftIcon={<Plus className="size-4" />}>
                  Nuevo contenido
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-y border-ink-100 bg-ink-50/50">
                  {['Contenido', 'Canal', 'Formato', 'Estado', 'Fecha', ''].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((content) => (
                  <tr
                    key={content.id}
                    className="border-b border-ink-50 transition last:border-0 hover:bg-brand-50/30"
                  >
                    <td className="px-5 py-3">
                      <p className="max-w-[320px] truncate text-sm font-semibold text-ink-900">
                        {content.title}
                      </p>
                      <p className="mt-0.5 max-w-[320px] truncate text-[11px] text-ink-400">
                        {content.summary?.trim() || 'Sin resumen'}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <ChannelBadge channel={content.channel} />
                    </td>
                    <td className="px-5 py-3">
                      <FormatBadge format={content.format} />
                    </td>
                    <td className="px-5 py-3">
                      <ContentStatusBadge status={content.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-ink-500">
                      {formatDate(content.publishedAt ?? content.scheduledAt ?? content.updatedAt)}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        to="/contents"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition hover:text-brand-700"
                      >
                        Abrir <ArrowRight className="size-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {workspace ? (
        <ContentFormModal
          open={contentModalOpen}
          onClose={() => setContentModalOpen(false)}
          workspaceId={workspace.id}
          onSaved={() => {
            query.reload()
          }}
        />
      ) : null}
    </div>
  )
}
