import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CalendarPlus } from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import type { Content } from '../../api/types'
import { CHANNEL_META, FORMAT_META } from '../../lib/constants'
import { defaultTaskInputValue } from '../../lib/utils'
import { Button } from '../ui/Button'
import { FormError, FormField, Input, Select } from '../ui/Form'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

const taskSchema = z.object({
  title: z.string().trim().min(2, 'Escribí un título para la tarea.').max(160, 'Máximo 160 caracteres.'),
  dueAt: z
    .string()
    .min(1, 'Elegí una fecha y hora.')
    .refine((value) => !Number.isNaN(new Date(value).getTime()), 'La fecha no es válida.'),
  reminder: z.enum(['none', '15', '30', '60', '1440']),
  contentId: z.string().optional(),
})

type TaskFormValues = z.infer<typeof taskSchema>

interface TaskFormModalProps {
  open: boolean
  onClose: () => void
  workspaceId: string
  contents: Content[]
  onCreated: () => void
}

export function TaskFormModal({ open, onClose, workspaceId, contents, onCreated }: TaskFormModalProps) {
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      dueAt: defaultTaskInputValue(),
      reminder: 'none',
      contentId: '',
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        title: '',
        dueAt: defaultTaskInputValue(),
        reminder: 'none',
        contentId: '',
      })
      setFormError(null)
    }
  }, [open, reset])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await api.createTask({
        workspaceId,
        title: values.title.trim(),
        dueAt: new Date(values.dueAt).toISOString(),
        reminderMinutesBefore: values.reminder === 'none' ? null : Number(values.reminder),
        contentId: values.contentId || null,
      })
      toast('Tarea creada en el calendario.')
      onCreated()
      onClose()
    } catch (submitError) {
      setFormError(errorMessage(submitError))
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva tarea"
      description="Agregá un deber con vencimiento y, si querés, vinculalo a un contenido."
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form="task-form" loading={isSubmitting} leftIcon={<CalendarPlus className="size-4" />}>
            Crear tarea
          </Button>
        </div>
      }
    >
      <form id="task-form" onSubmit={onSubmit} className="space-y-4">
        <FormField label="Título" htmlFor="task-title" error={errors.title?.message} required>
          <Input id="task-title" placeholder="Ej. Revisar guion del próximo video" autoFocus {...register('title')} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Vence" htmlFor="task-due" error={errors.dueAt?.message} required>
            <Input id="task-due" type="datetime-local" {...register('dueAt')} />
          </FormField>
          <FormField label="Recordatorio" htmlFor="task-reminder" error={errors.reminder?.message}>
            <Select id="task-reminder" {...register('reminder')}>
              <option value="none">Sin recordatorio</option>
              <option value="15">15 minutos antes</option>
              <option value="30">30 minutos antes</option>
              <option value="60">1 hora antes</option>
              <option value="1440">1 día antes</option>
            </Select>
          </FormField>
        </div>

        <FormField
          label="Contenido vinculado"
          htmlFor="task-content"
          error={errors.contentId?.message}
          hint="Opcional. La tarea va a aparecer junto a esa pieza."
        >
          <Select id="task-content" {...register('contentId')}>
            <option value="">Sin contenido vinculado</option>
            {contents.map((content) => (
              <option key={content.id} value={content.id}>
                {content.title} · {CHANNEL_META[content.channel].label} · {FORMAT_META[content.format].label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormError message={formError} />
      </form>
    </Modal>
  )
}
