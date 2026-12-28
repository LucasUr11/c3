import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  if (value instanceof Date) return isValid(value) ? value : null
  const parsed = parseISO(value)
  return isValid(parsed) ? parsed : null
}

export function formatDate(
  value: string | Date | null | undefined,
  pattern = "d 'de' MMM, yyyy",
): string {
  const date = toDate(value)
  if (!date) return 'Sin fecha'
  return format(date, pattern, { locale: es })
}

export function formatShortDate(value: string | Date | null | undefined): string {
  return formatDate(value, 'd MMM yyyy')
}

export function formatMonth(value: string | Date | null | undefined): string {
  return formatDate(value, 'MMM yyyy')
}

export function formatTime(value: string | Date | null | undefined, timeZone?: string): string {
  const date = toDate(value)
  if (!date) return ''
  try {
    return new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }).format(date)
  } catch {
    return format(date, 'HH:mm')
  }
}

export function formatDateTime(
  value: string | Date | null | undefined,
  timeZone?: string,
): string {
  const date = toDate(value)
  if (!date) return 'Sin fecha'
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }).format(date)
  } catch {
    return format(date, "d MMM yyyy · HH:mm", { locale: es })
  }
}

export function formatRelative(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return 'Sin fecha'
  return formatDistanceToNowStrict(date, { addSuffix: true, locale: es })
}

export function toDateTimeLocal(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return ''
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

export function toLocalInputValue(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

export function todayInputValue(): string {
  const now = new Date()
  now.setMinutes(0, 0, 0)
  return toLocalInputValue(now)
}

export function defaultTaskInputValue(): string {
  const date = new Date()
  date.setHours(18, 0, 0, 0)
  return toLocalInputValue(date)
}

export function dateKey(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return ''
  return format(date, 'yyyy-MM-dd')
}

export function weekdayLabels(): string[] {
  return ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'C3'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function truncate(value: string, length: number): string {
  if (value.length <= length) return value
  return `${value.slice(0, length).trimEnd()}…`
}

export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural
}
