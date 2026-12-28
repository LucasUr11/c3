import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CalendarClock, Save } from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import type { Content, ContentChannel, ContentFormat, ContentStatus, ProductionStage } from '../../api/types'
import {
  CHANNEL_OPTIONS,
  CONTENT_STATUS_OPTIONS,
  FORMAT_OPTIONS,
  STAGE_OPTIONS,
} from '../../lib/constants'
import { toDateTimeLocal } from '../../lib/utils'
import { Button } from '../ui/Button'
import { FormError, FormField, Input, Select, Textarea } from '../ui/Form'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

const contentSchema = z.object({
  title: z.string().trim().min(3, 'El título debe tener al menos 3 caracteres.').max(140, 'Máximo 140 caracteres.'),
  summary: z.string().trim().max(1200, 'Máximo 1200 caracteres.').optional(),
  channel: z.enum(['youtube', 'instagram', 'tiktok', 'other']),
  format: z.enum(['long_video', 'short_reel', 'carousel', 'story', 'other']),
  status: z.enum(['idea', 'pending', 'published']),
  productionStage: z.enum(['script', 'editing', 'review', 'none']),
  scheduledAt: z
    .string()
    .optional()
    .refine(
      (value) => !value || !Number.isNaN(new Date(value).getTime()),
      'Ingresá una fecha y hora válidas.',
    ),
})

type ContentFormValues = z.infer<typeof contentSchema>

function buildDefaults(content: Content | null): ContentFormValues {
  return {
    title: content?.title ?? '',
    summary: content?.summary ?? '',
    channel: content?.channel ?? 'youtube',
    format: content?.format ?? 'short_reel',
    status: content?.status ?? 'pending',
    productionStage: content?.productionStage ?? 'script',
    scheduledAt: toDateTimeLocal(content?.scheduledAt),
  }
}

interface ContentFormModalProps {
  open: boolean
  onClose: () => void
  workspaceId: string
  content?: Content | null
  onSaved: (content: Content) => void
}

export function ContentFormModal({
  open,
  onClose,
  workspaceId,
  content = null,
  onSaved,
}: ContentFormModalProps) {
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ContentFormValues>({
    resolver: zodResolver(contentSchema),
    defaultValues: buildDefaults(content),
  })

  useEffect(() => {
    if (open) {
      reset(buildDefaults(content))
      setFormError(null)
    }
  }, [open, content, reset])

  const status = watch('status')

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const payload = {
        title: values.title.trim(),
        summary: values.summary?.trim() ? values.summary.trim() : null,
        channel: values.channel as ContentChannel,
        format: values.format as ContentFormat,
        status: values.status as ContentStatus,
        productionStage:
          values.productionStage === 'none' ? null : (values.productionStage as ProductionStage),
        scheduledAt: values.scheduledAt ? new Date(values.scheduledAt).toISOString() : null,
      }

      let saved: Content
      if (content) {
        saved = await api.updateContent(content.id, payload)
      } else {
        saved = await api.createContent({ workspaceId, ...payload })
      }

      if (payload.status === 'published' && !saved.publishedAt) {
        saved = await api.updateContent(saved.id, { publishedAt: new Date().toISOString() })
      } else if (payload.status !== 'published' && saved.publishedAt) {
        saved = await api.updateContent(saved.id, { publishedAt: null })
      }

      toast(content ? 'Contenido actualizado.' : 'Contenido creado correctamente.')
      onSaved(saved)
      onClose()
    } catch (submitError) {
      setFormError(errorMessage(submitError))
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={content ? 'Editar contenido' : 'Nuevo contenido'}
      description={
        content
          ? 'Actualizá los datos, el estado y la etapa de producción.'
          : 'Sumá una pieza al pipeline de tu workspace.'
      }
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form="content-form" loading={isSubmitting} leftIcon={<Save className="size-4" />}>
            {content ? 'Guardar cambios' : 'Crear contenido'}
          </Button>
        </div>
      }
    >
      <form id="content-form" onSubmit={onSubmit} className="space-y-4">
        <FormField label="Título" htmlFor="content-title" error={errors.title?.message} required>
          <Input
            id="content-title"
            placeholder="Ej. Rutina de contenido para una semana"
            autoFocus
            {...register('title')}
          />
        </FormField>

        <FormField
          label="Resumen"
          htmlFor="content-summary"
          error={errors.summary?.message}
          hint="Opcional. Una línea con el ángulo o la promesa de la pieza."
        >
          <Textarea
            id="content-summary"
            placeholder="De qué se trata, para quién es y qué va a aprender…"
            rows={3}
            {...register('summary')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Canal" htmlFor="content-channel" error={errors.channel?.message}>
            <Select id="content-channel" {...register('channel')}>
              {CHANNEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Formato" htmlFor="content-format" error={errors.format?.message}>
            <Select id="content-format" {...register('format')}>
              {FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Estado" htmlFor="content-status" error={errors.status?.message}>
            <Select id="content-status" {...register('status')}>
              {CONTENT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Etapa de producción"
            htmlFor="content-stage"
            error={errors.productionStage?.message}
            hint={status === 'published' ? 'En publicados la etapa puede quedar sin asignar.' : undefined}
          >
            <Select id="content-stage" {...register('productionStage')}>
              <option value="script">Guion</option>
              {STAGE_OPTIONS.filter((option) => option.value !== 'script').map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              <option value="none">Sin etapa</option>
            </Select>
          </FormField>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-ink-50/50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <CalendarClock className="size-4 text-brand-500" />
            <p className="text-xs font-semibold text-ink-800">Programación</p>
          </div>
          <FormField
            label="Fecha y hora de publicación"
            htmlFor="content-scheduled"
            error={errors.scheduledAt?.message}
            hint="Opcional. Podés programarlo ahora o hacerlo desde el calendario."
          >
            <Input id="content-scheduled" type="datetime-local" {...register('scheduledAt')} />
          </FormField>
        </div>

        <FormError message={formError} />
      </form>
    </Modal>
  )
}
