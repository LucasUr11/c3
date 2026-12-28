import type {
  ContentChannel,
  ContentFormat,
  ContentStatus,
  IdeaStatus,
  ProductionStage,
} from '../api/types'

export interface BadgeMeta {
  label: string
  className: string
  dotClassName?: string
}

export const CHANNEL_META: Record<ContentChannel, BadgeMeta> = {
  youtube: {
    label: 'YouTube',
    className: 'border-red-100 bg-red-50 text-red-600',
    dotClassName: 'bg-red-500',
  },
  instagram: {
    label: 'Instagram',
    className: 'border-pink-100 bg-pink-50 text-pink-600',
    dotClassName: 'bg-pink-500',
  },
  tiktok: {
    label: 'TikTok',
    className: 'border-ink-200 bg-ink-50 text-ink-800',
    dotClassName: 'bg-ink-800',
  },
  other: {
    label: 'Otro canal',
    className: 'border-brand-100 bg-brand-50 text-brand-700',
    dotClassName: 'bg-brand-500',
  },
}

export const FORMAT_META: Record<ContentFormat, BadgeMeta> = {
  long_video: {
    label: 'Video largo',
    className: 'border-sky-100 bg-sky-50 text-sky-700',
  },
  short_reel: {
    label: 'Short / Reel',
    className: 'border-coral-100 bg-coral-50 text-coral-600',
  },
  carousel: {
    label: 'Carrusel',
    className: 'border-amber-100 bg-amber-50 text-amber-700',
  },
  story: {
    label: 'Historia',
    className: 'border-fuchsia-100 bg-fuchsia-50 text-fuchsia-700',
  },
  other: {
    label: 'Otro formato',
    className: 'border-ink-200 bg-ink-50 text-ink-600',
  },
}

export const CONTENT_STATUS_META: Record<ContentStatus, BadgeMeta> = {
  idea: {
    label: 'Idea',
    className: 'border-brand-100 bg-brand-50 text-brand-700',
    dotClassName: 'bg-brand-500',
  },
  pending: {
    label: 'Pendiente',
    className: 'border-amber-100 bg-amber-50 text-amber-700',
    dotClassName: 'bg-amber-500',
  },
  published: {
    label: 'Publicado',
    className: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    dotClassName: 'bg-emerald-500',
  },
}

export const IDEA_STATUS_META: Record<IdeaStatus, BadgeMeta> = {
  raw: {
    label: 'Cruda',
    className: 'border-ink-200 bg-ink-50 text-ink-600',
    dotClassName: 'bg-ink-400',
  },
  developing: {
    label: 'En desarrollo',
    className: 'border-sky-100 bg-sky-50 text-sky-700',
    dotClassName: 'bg-sky-500',
  },
  promoted: {
    label: 'Promovida',
    className: 'border-brand-100 bg-brand-50 text-brand-700',
    dotClassName: 'bg-brand-500',
  },
  archived: {
    label: 'Archivada',
    className: 'border-ink-200 bg-ink-50 text-ink-400',
    dotClassName: 'bg-ink-300',
  },
}

export const STAGE_META: Record<ProductionStage, BadgeMeta> = {
  script: {
    label: 'Guion',
    className: 'border-violet-100 bg-violet-50 text-violet-700',
    dotClassName: 'bg-violet-500',
  },
  editing: {
    label: 'Edición',
    className: 'border-coral-100 bg-coral-50 text-coral-600',
    dotClassName: 'bg-coral-500',
  },
  review: {
    label: 'Revisión',
    className: 'border-teal-100 bg-teal-50 text-teal-700',
    dotClassName: 'bg-teal-500',
  },
}

export const CHANNEL_OPTIONS = Object.entries(CHANNEL_META).map(([value, meta]) => ({
  value: value as ContentChannel,
  label: meta.label,
}))

export const FORMAT_OPTIONS = Object.entries(FORMAT_META).map(([value, meta]) => ({
  value: value as ContentFormat,
  label: meta.label,
}))

export const CONTENT_STATUS_OPTIONS = Object.entries(CONTENT_STATUS_META).map(([value, meta]) => ({
  value: value as ContentStatus,
  label: meta.label,
}))

export const IDEA_STATUS_OPTIONS = Object.entries(IDEA_STATUS_META).map(([value, meta]) => ({
  value: value as IdeaStatus,
  label: meta.label,
}))

export const STAGE_OPTIONS = Object.entries(STAGE_META).map(([value, meta]) => ({
  value: value as ProductionStage,
  label: meta.label,
}))

export const STATUS_COLORS: Record<ContentStatus, string> = {
  idea: '#8b5cf6',
  pending: '#f59e0b',
  published: '#10b981',
}

export const CHANNEL_COLORS: Record<ContentChannel, string> = {
  youtube: '#ef4444',
  instagram: '#ec4899',
  tiktok: '#312e45',
  other: '#8b5cf6',
}

export const FORMAT_COLORS: Record<ContentFormat, string> = {
  long_video: '#0ea5e9',
  short_reel: '#ff6f61',
  carousel: '#f59e0b',
  story: '#d946ef',
  other: '#948da7',
}

export const STAGE_COLORS: Record<ProductionStage, string> = {
  script: '#8b5cf6',
  editing: '#ff6f61',
  review: '#14b8a6',
}

export const PERIOD_OPTIONS = [
  { value: '30d', label: 'Últimos 30 días' },
  { value: '90d', label: 'Últimos 90 días' },
  { value: '12m', label: 'Últimos 12 meses' },
  { value: 'all', label: 'Todo el historial' },
] as const

export type PeriodValue = (typeof PERIOD_OPTIONS)[number]['value']
