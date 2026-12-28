import type { ReactNode } from 'react'
import type { ContentChannel, ContentFormat, ContentStatus, IdeaStatus, ProductionStage } from '../../api/types'
import {
  CHANNEL_META,
  CONTENT_STATUS_META,
  FORMAT_META,
  IDEA_STATUS_META,
  STAGE_META,
} from '../../lib/constants'
import { cn } from '../../lib/utils'

interface BadgeProps {
  children: ReactNode
  className?: string
  dotClassName?: string
}

export function Badge({ children, className, dotClassName }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap',
        className,
      )}
    >
      {dotClassName ? <span className={cn('size-1.5 rounded-full', dotClassName)} /> : null}
      {children}
    </span>
  )
}

export function ChannelBadge({ channel }: { channel: ContentChannel }) {
  const meta = CHANNEL_META[channel]
  return (
    <Badge className={meta.className} dotClassName={meta.dotClassName}>
      {meta.label}
    </Badge>
  )
}

export function FormatBadge({ format }: { format: ContentFormat }) {
  const meta = FORMAT_META[format]
  return <Badge className={meta.className}>{meta.label}</Badge>
}

export function ContentStatusBadge({ status }: { status: ContentStatus }) {
  const meta = CONTENT_STATUS_META[status]
  return (
    <Badge className={meta.className} dotClassName={meta.dotClassName}>
      {meta.label}
    </Badge>
  )
}

export function IdeaStatusBadge({ status }: { status: IdeaStatus }) {
  const meta = IDEA_STATUS_META[status]
  return (
    <Badge className={meta.className} dotClassName={meta.dotClassName}>
      {meta.label}
    </Badge>
  )
}

export function StageBadge({ stage }: { stage: ProductionStage }) {
  const meta = STAGE_META[stage]
  return (
    <Badge className={meta.className} dotClassName={meta.dotClassName}>
      {meta.label}
    </Badge>
  )
}
