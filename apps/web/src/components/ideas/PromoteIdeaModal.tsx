import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, Sparkles } from 'lucide-react'
import { api, errorMessage } from '../../api/client'
import type { Idea, PromoteIdeaInput, PromoteIdeaResult } from '../../api/types'
import { CHANNEL_OPTIONS, FORMAT_OPTIONS } from '../../lib/constants'
import { Button } from '../ui/Button'
import { FormError, FormField, Input, Select, Textarea } from '../ui/Form'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'

const promoteSchema = z.object({
  channel: z.enum(['youtube', 'instagram', 'tiktok', 'other']),
  format: z.enum(['long_video', 'short_reel', 'carousel', 'story', 'other']),
  title: z.string().trim().max(140, 'Máximo 140 caracteres.').optional(),
  summary: z.string().trim().max(1200, 'Máximo 1200 caracteres.').optional(),
})

type PromoteFormValues = z.infer<typeof promoteSchema>

interface PromoteIdeaModalProps {
  open: boolean
  onClose: () => void
  idea: Idea | null
  onPromoted: (result: PromoteIdeaResult) => void
}

export function PromoteIdeaModal({ open, onClose, idea, onPromoted }: PromoteIdeaModalProps) {
  const { toast } = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PromoteFormValues>({
    resolver: zodResolver(promoteSchema),
    defaultValues: { channel: 'youtube', format: 'short_reel', title: '', summary: '' },
  })

  useEffect(() => {
    if (open && idea) {
      reset({
        channel: 'youtube',
        format: 'short_reel',
        title: idea.title ?? idea.rawText.slice(0, 80),
        summary: idea.notes ?? idea.rawText,
      })
      setFormError(null)
    }
  }, [open, idea, reset])

  const onSubmit = handleSubmit(async (values) => {
    if (!idea) return
    setFormError(null)
    try {
      const payload: PromoteIdeaInput = {
        channel: values.channel,
        format: values.format,
        title: values.title?.trim() || undefined,
        summary: values.summary?.trim() || undefined,
      }
      const result = await api.promoteIdea(idea.id, payload)
      toast('Idea enviada a Contenidos. Ya podés seguirla en el pipeline.')
      onPromoted(result)
      onClose()
    } catch (submitError) {
      setFormError(errorMessage(submitError))
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enviar idea a Contenidos"
      description="Se va a crear un contenido en estado idea y la idea original quedará marcada como promovida."
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="promote-idea-form"
            loading={isSubmitting}
            leftIcon={<ArrowRight className="size-4" />}
          >
            Enviar a Contenidos
          </Button>
        </div>
      }
    >
      <form id="promote-idea-form" onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink-800">Idea original</p>
            <p className="mt-1 line-clamp-3 text-xs leading-5 text-ink-500">{idea?.rawText}</p>
          </div>
        </div>

        <FormField label="Título del contenido" htmlFor="promote-title" error={errors.title?.message}>
          <Input id="promote-title" {...register('title')} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Canal" htmlFor="promote-channel" error={errors.channel?.message}>
            <Select id="promote-channel" {...register('channel')}>
              {CHANNEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Formato" htmlFor="promote-format" error={errors.format?.message}>
            <Select id="promote-format" {...register('format')}>
              {FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Resumen" htmlFor="promote-summary" error={errors.summary?.message}>
          <Textarea id="promote-summary" rows={4} {...register('summary')} />
        </FormField>

        <FormError message={formError} />
      </form>
    </Modal>
  )
}
