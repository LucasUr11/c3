import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CalendarClock } from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import type { Content } from '../../api/types'
import { CHANNEL_META, FORMAT_META } from '../../lib/constants'
import { todayInputValue } from '../../lib/utils'
import { Button } from '../ui/Button'
import { FormError, FormField, Input, Select } from '../ui/Form'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

const scheduleSchema = z.object({
  contentId: z.string().min(1, 'Elegí un contenido para programar.'),
  scheduledAt: z
    .string()
    .min(1, 'Elegí fecha y hora.')
    .refine((value) => !Number.isNaN(new Date(value).getTime()), 'La fecha no es válida.'),
})

type ScheduleFormValues = z.infer<typeof scheduleSchema>

interface ScheduleContentModalProps {
  open: boolean
  onClose: () => void
  contents: Content[]
  onScheduled: () => void
}

export function ScheduleContentModal({ open, onClose, contents, onScheduled }: ScheduleContentModalProps) {
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const schedulable = useMemo(
    () => contents.filter((content) => content.status !== 'published'),
    [contents],
  )
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: { contentId: '', scheduledAt: todayInputValue() },
  })

  useEffect(() => {
    if (open) {
      reset({
        contentId: schedulable[0]?.id ?? '',
        scheduledAt: todayInputValue(),
      })
      setFormError(null)
    }
  }, [open, schedulable, reset])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await api.updateContent(values.contentId, {
        scheduledAt: new Date(values.scheduledAt).toISOString(),
      })
      toast('Contenido programado en el calendario.')
      onScheduled()
      onClose()
    } catch (submitError) {
      setFormError(errorMessage(submitError))
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Programar contenido"
      description="Elegí una pieza del pipeline y asignale fecha y hora de publicación."
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="schedule-content-form"
            loading={isSubmitting}
            leftIcon={<CalendarClock className="size-4" />}
            disabled={schedulable.length === 0}
          >
            Programar
          </Button>
        </div>
      }
    >
      {schedulable.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-200 bg-ink-50/50 p-6 text-center">
          <p className="text-sm font-semibold text-ink-800">No hay contenidos disponibles</p>
          <p className="mt-1 text-xs leading-5 text-ink-500">
            Creá un contenido nuevo o cambiá el estado de uno publicado para poder programarlo.
          </p>
        </div>
      ) : (
        <form id="schedule-content-form" onSubmit={onSubmit} className="space-y-4">
          <FormField label="Contenido" htmlFor="schedule-content" error={errors.contentId?.message} required>
            <Select id="schedule-content" {...register('contentId')}>
              {schedulable.map((content) => (
                <option key={content.id} value={content.id}>
                  {content.title} · {CHANNEL_META[content.channel].label} · {FORMAT_META[content.format].label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Fecha y hora" htmlFor="schedule-date" error={errors.scheduledAt?.message} required>
            <Input id="schedule-date" type="datetime-local" {...register('scheduledAt')} />
          </FormField>

          <FormError message={formError} />
        </form>
      )}
    </Modal>
  )
}
