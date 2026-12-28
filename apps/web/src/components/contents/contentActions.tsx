import {
  CheckCircle2,
  Circle,
  FileText,
  Pencil,
  PlayCircle,
  Scissors,
  Sparkles,
  Trash2,
} from 'lucide-react'
import type { Content, ContentStatus, ProductionStage } from '../../api/types'
import {
  CONTENT_STATUS_META,
  STAGE_META,
} from '../../lib/constants'
import { formatDate, formatTime, formatRelative } from '../../lib/utils'
import type { ActionSection } from '../ui/ActionMenu'

interface ContentActionHandlers {
  onEdit: (content: Content) => void
  onDelete: (content: Content) => void
  onChangeStatus: (content: Content, status: ContentStatus) => void
  onChangeStage: (content: Content, stage: ProductionStage | null) => void
}

const STATUS_ICONS = {
  idea: <Sparkles className="size-4" />,
  pending: <Circle className="size-4" />,
  published: <CheckCircle2 className="size-4" />,
}

const STAGE_ICONS = {
  script: <FileText className="size-4" />,
  editing: <Scissors className="size-4" />,
  review: <PlayCircle className="size-4" />,
}

export function buildContentActions(
  content: Content,
  handlers: ContentActionHandlers,
): ActionSection[] {
  const statusItems = (Object.keys(CONTENT_STATUS_META) as ContentStatus[]).map((status) => ({
    label:
      status === content.status
        ? `Estado actual: ${CONTENT_STATUS_META[status].label}`
        : `Marcar como ${CONTENT_STATUS_META[status].label.toLowerCase()}`,
    icon: STATUS_ICONS[status],
    onSelect: () => handlers.onChangeStatus(content, status),
    disabled: status === content.status,
  }))

  const stageItems = (Object.keys(STAGE_META) as ProductionStage[]).map((stage) => ({
    label:
      stage === content.productionStage
        ? `Etapa actual: ${STAGE_META[stage].label}`
        : `Pasar a ${STAGE_META[stage].label.toLowerCase()}`,
    icon: STAGE_ICONS[stage],
    onSelect: () => handlers.onChangeStage(content, stage),
    disabled: stage === content.productionStage,
  }))

  return [
    { label: 'Estado', items: statusItems },
    {
      label: 'Producción',
      items: [
        ...stageItems,
        {
          label: 'Quitar etapa',
          icon: <Circle className="size-4" />,
          onSelect: () => handlers.onChangeStage(content, null),
          disabled: content.productionStage === null,
        },
      ],
    },
    {
      label: 'Contenido',
      items: [
        {
          label: 'Editar contenido',
          icon: <Pencil className="size-4" />,
          onSelect: () => handlers.onEdit(content),
        },
        {
          label: 'Eliminar contenido',
          icon: <Trash2 className="size-4" />,
          onSelect: () => handlers.onDelete(content),
          tone: 'danger' as const,
        },
      ],
    },
  ]
}

export function contentDateLabel(content: Content): string {
  if (content.status === 'published') {
    return `Publicado ${formatDate(content.publishedAt ?? content.updatedAt, 'd MMM yyyy')}`
  }
  if (content.scheduledAt) {
    return `Programado ${formatDate(content.scheduledAt, 'd MMM')} · ${formatTime(content.scheduledAt)}`
  }
  return `Editado ${formatRelative(content.updatedAt)}`
}
