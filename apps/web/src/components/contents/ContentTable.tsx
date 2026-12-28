import type { Content, ContentStatus, ProductionStage } from '../../api/types'
import { ActionMenu } from '../ui/ActionMenu'
import { ChannelBadge, ContentStatusBadge, FormatBadge, StageBadge } from '../ui/Badge'
import { ChannelIcon } from './ChannelIcon'
import { buildContentActions, contentDateLabel } from './contentActions'

interface ContentTableProps {
  contents: Content[]
  onEdit: (content: Content) => void
  onDelete: (content: Content) => void
  onChangeStatus: (content: Content, status: ContentStatus) => void
  onChangeStage: (content: Content, stage: ProductionStage | null) => void
}

export function ContentTable({
  contents,
  onEdit,
  onDelete,
  onChangeStatus,
  onChangeStage,
}: ContentTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50/60">
              <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Contenido
              </th>
              <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Canal
              </th>
              <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Formato
              </th>
              <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Estado
              </th>
              <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Etapa
              </th>
              <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-400">
                Fecha
              </th>
              <th className="w-12 px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {contents.map((content) => (
              <tr
                key={content.id}
                className="group border-b border-ink-50 transition last:border-0 hover:bg-brand-50/30"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <ChannelIcon channel={content.channel} size="md" />
                    <div className="min-w-0">
                      <p className="max-w-[300px] truncate text-sm font-semibold text-ink-900">
                        {content.title}
                      </p>
                      <p className="mt-0.5 max-w-[340px] truncate text-[11px] text-ink-400">
                        {content.summary?.trim() || 'Sin resumen'}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5">
                  <ChannelBadge channel={content.channel} />
                </td>
                <td className="px-3 py-3.5">
                  <FormatBadge format={content.format} />
                </td>
                <td className="px-3 py-3.5">
                  <ContentStatusBadge status={content.status} />
                </td>
                <td className="px-3 py-3.5">
                  {content.productionStage ? (
                    <StageBadge stage={content.productionStage} />
                  ) : (
                    <span className="text-xs text-ink-300">—</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-xs text-ink-500">
                  {contentDateLabel(content)}
                </td>
                <td className="px-3 py-3.5">
                  <ActionMenu
                    sections={buildContentActions(content, {
                      onEdit,
                      onDelete,
                      onChangeStatus,
                      onChangeStage,
                    })}
                    label="Acciones del contenido"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
