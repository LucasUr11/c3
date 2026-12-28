import type {
  CalendarPayload,
  CalendarTask,
  Content,
  ContentFilters,
  CreateContentInput,
  CreateIdeaInput,
  CreateTaskInput,
  Idea,
  PromoteIdeaInput,
  PromoteIdeaResult,
  StatsPayload,
  UpdateContentInput,
  UpdateIdeaInput,
  UpdateTaskInput,
  UpdateWorkspaceInput,
  Workspace,
} from './types'

const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3001/api'
).replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options
  let response: Response

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(
      'No pudimos conectar con el servidor. Verificá que la API esté corriendo en el puerto 3001.',
      0,
    )
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === 'string'
        ? payload.error
        : `La solicitud falló con el código ${response.status}.`
    throw new ApiError(message, response.status)
  }

  if (isRecord(payload) && 'data' in payload) {
    return payload.data as T
  }

  return payload as T
}

function queryString(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const result = search.toString()
  return result ? `?${result}` : ''
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Ocurrió un error inesperado. Intentá de nuevo.'
}

export const api = {
  getDefaultWorkspace: () => request<Workspace>('/workspaces/default'),

  listWorkspaces: () => request<Workspace[]>('/workspaces'),

  updateWorkspace: (id: string, input: UpdateWorkspaceInput) =>
    request<Workspace>(`/workspaces/${id}`, { method: 'PATCH', body: input }),

  listIdeas: (workspaceId: string, status?: string) =>
    request<Idea[]>(`/ideas${queryString({ workspaceId, status })}`),

  createIdea: (input: CreateIdeaInput) =>
    request<Idea>('/ideas', { method: 'POST', body: input }),

  updateIdea: (id: string, input: UpdateIdeaInput) =>
    request<Idea>(`/ideas/${id}`, { method: 'PATCH', body: input }),

  deleteIdea: (id: string) => request<{ ok: boolean }>(`/ideas/${id}`, { method: 'DELETE' }),

  promoteIdea: (id: string, input: PromoteIdeaInput) =>
    request<PromoteIdeaResult>(`/ideas/${id}/promote`, { method: 'POST', body: input }),

  listContents: (filters: ContentFilters) =>
    request<Content[]>(
      `/contents${queryString({
        workspaceId: filters.workspaceId,
        status: filters.status,
        channel: filters.channel,
        format: filters.format,
        q: filters.q,
      })}`,
    ),

  createContent: (input: CreateContentInput) =>
    request<Content>('/contents', { method: 'POST', body: input }),

  updateContent: (id: string, input: UpdateContentInput) =>
    request<Content>(`/contents/${id}`, { method: 'PATCH', body: input }),

  deleteContent: (id: string) =>
    request<{ ok: boolean }>(`/contents/${id}`, { method: 'DELETE' }),

  getCalendar: (workspaceId: string) =>
    request<CalendarPayload>(`/calendar${queryString({ workspaceId })}`),

  createTask: (input: CreateTaskInput) =>
    request<CalendarTask>('/calendar/tasks', { method: 'POST', body: input }),

  updateTask: (id: string, input: UpdateTaskInput) =>
    request<CalendarTask>(`/calendar/tasks/${id}`, { method: 'PATCH', body: input }),

  deleteTask: (id: string) =>
    request<{ ok: boolean }>(`/calendar/tasks/${id}`, { method: 'DELETE' }),

  getStats: (workspaceId: string) =>
    request<StatsPayload>(`/stats${queryString({ workspaceId })}`),
}
