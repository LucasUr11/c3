import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Save } from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import type { Idea } from '../../api/types'
import { IDEA_STATUS_OPTIONS } from '../../lib/constants'
import { Button } from '../ui/Button'
import { FormError, FormField, Input, Select, Textarea } from '../ui/Form'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

const ideaSchema = z.object({
  rawText: z.string().trim().min(1, 'La idea no puede quedar vacía.').max(4000, 'Máximo 4000 caracteres.'),
  title: z.string().trim().max(140, 'Máximo 140 caracteres.').optional(),
  notes: z.string().trim().max(3000, 'Máximo 3000 caracteres.').optional(),
  status: z.enum(['raw', 'developing', 'promoted', 'archived']),
})

type IdeaFormValues = z.infer<typeof ideaSchema>

interface IdeaEditModalProps {
  open: boolean
  onClose: () => void
  idea: Idea | null
  onSaved: () => void
}

export function IdeaEditModal({ open, onClose, idea, onSaved }: IdeaEditModalProps) {
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IdeaFormValues>({
    resolver: zodResolver(ideaSchema),
    defaultValues: { rawText: '', title: '', notes: '', status: 'raw' },
  })

  useEffect(() => {
    if (open && idea) {
      reset({
        rawText: idea.rawText,
        title: idea.title ?? '',
        notes: idea.notes ?? '',
        status: idea.status,
      })
      setFormError(null)
    }
  }, [open, idea, reset])

  const onSubmit = handleSubmit(async (values) => {
    if (!idea) return
    setFormError(null)
    try {
      await api.updateIdea(idea.id, {
        rawText: values.rawText.trim(),
        title: values.title?.trim() ?? '',
        notes: values.notes?.trim() ?? '',
        status: values.status,
      })
      toast('Idea actualizada.')
      onSaved()
      onClose()
    } catch (submitError) {
      setFormError(errorMessage(submitError))
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar idea"
      description="Ajustá el texto, sumá notas y mové la idea dentro del embudo."
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form="idea-edit-form" loading={isSubmitting} leftIcon={<Save className="size-4" />}>
            Guardar idea
          </Button>
        </div>
      }
    >
      <form id="idea-edit-form" onSubmit={onSubmit} className="space-y-4">
        <FormField label="Idea" htmlFor="idea-raw-text" error={errors.rawText?.message} required>
          <Textarea id="idea-raw-text" rows={5} autoFocus {...register('rawText')} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Título" htmlFor="idea-title" error={errors.title?.message}>
            <Input id="idea-title" placeholder="Título corto para reconocerla" {...register('title')} />
          </FormField>
          <FormField label="Estado" htmlFor="idea-status" error={errors.status?.message}>
            <Select id="idea-status" {...register('status')}>
              {IDEA_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField
          label="Notas de desarrollo"
          htmlFor="idea-notes"
          error={errors.notes?.message}
          hint="Ángulos, referencias, hooks o próximos pasos."
        >
          <Textarea id="idea-notes" rows={4} placeholder="¿Cómo la llevarías a contenido?" {...register('notes')} />
        </FormField>

        <FormError message={formError} />
      </form>
    </Modal>
  )
}
