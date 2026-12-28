import { CalendarClock } from 'lucide-react'
import type { Content, ContentStatus, ProductionStage } from '../../api/types'
import { cn, truncate } from '../../lib/utils'
import { ActionMenu } from '../ui/ActionMenu'
import { ChannelBadge, ContentStatusBadge, FormatBadge, StageBadge } from '../ui/Badge'
import { ChannelIcon } from './ChannelIcon'
import { buildContentActions, contentDateLabel } from './contentActions'

interface ContentCardProps {
  content: Content
  onEdit: (content: Content) => void
  onDelete: (content: Content) => void
  onChangeStatus: (content: Content, status: ContentStatus) => void
  onChangeStage: (content: Content, stage: ProductionStage | null) => void
}

export function ContentCard({
  content,
  onEdit,
  onDelete,
  onChangeStatus,
  onChangeStage,
}: ContentCardProps) {
  const actions = buildContentActions(content, { onEdit, onDelete, onChangeStatus, onChangeStage })

  return (
    <article
      data-content-id={content.id}
      className="group relative flex flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lifted"
    >
      <div className="flex items-start gap-3">
        <ChannelIcon channel={content.channel} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-sm font-semibold leading-5 text-ink-900">
              {content.title}
            </h3>
            <ActionMenu sections={actions} label="Acciones del contenido" />
          </div>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">
            {content.summary?.trim() || 'Sin resumen todavía.'}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <ChannelBadge channel={content.channel} />
        <FormatBadge format={content.format} />
        {content.status === 'pending' && content.productionStage ? (
          <StageBadge stage={content.productionStage} />
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink-50 pt-3">
        <span
          className={cn(
            'flex min-w-0 items-center gap-1.5 text-[11px] font-medium',
            content.scheduledAt && content.status !== 'published' ? 'text-brand-600' : 'text-ink-400',
          )}
        >
          {content.scheduledAt && content.status !== 'published' ? (
            <CalendarClock className="size-3.5 shrink-0" />
          ) : null}
          <span className="truncate">{truncate(contentDateLabel(content), 44)}</span>
        </span>
        <ContentStatusBadge status={content.status} />
      </div>
    </article>
  )
}
