import { Camera, Globe2, Play, AudioLines } from 'lucide-react'
import type { ContentChannel } from '../../api/types'
import { cn } from '../../lib/utils'

const ICONS = {
  youtube: Play,
  instagram: Camera,
  tiktok: AudioLines,
  other: Globe2,
}

const STYLES: Record<ContentChannel, string> = {
  youtube: 'bg-red-50 text-red-500',
  instagram: 'bg-pink-50 text-pink-500',
  tiktok: 'bg-ink-100 text-ink-800',
  other: 'bg-brand-50 text-brand-600',
}

export function ChannelIcon({
  channel,
  className,
  size = 'md',
}: {
  channel: ContentChannel
  className?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const Icon = ICONS[channel]
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl',
        STYLES[channel],
        size === 'sm' && 'size-7 rounded-lg',
        size === 'md' && 'size-9',
        size === 'lg' && 'size-11 rounded-2xl',
        className,
      )}
    >
      <Icon className={cn(size === 'sm' && 'size-3.5', size === 'md' && 'size-4', size === 'lg' && 'size-5')} />
    </span>
  )
}
