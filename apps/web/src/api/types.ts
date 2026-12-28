export type WorkspacePlan = 'free' | 'pro'

export interface Workspace {
  id: string
  ownerId: string
  name: string
  plan: WorkspacePlan
  timezone: string
  aiUsageCount: number
  aiUsageLimit: number
  aiResetAt: string
  createdAt: string
  updatedAt: string
}

export type IdeaStatus = 'raw' | 'developing' | 'promoted' | 'archived'

export interface Idea {
  id: string
  workspaceId: string
  rawText: string
  title: string | null
  notes: string | null
  aiExpansion: string | null
  status: IdeaStatus
  promotedContentId: string | null
  createdAt: string
  updatedAt: string
}

export type ContentChannel = 'youtube' | 'instagram' | 'tiktok' | 'other'
export type ContentFormat = 'long_video' | 'short_reel' | 'carousel' | 'story' | 'other'
export type ContentStatus = 'idea' | 'pending' | 'published'
export type ProductionStage = 'script' | 'editing' | 'review'

export interface Content {
  id: string
  workspaceId: string
  title: string
  summary: string | null
  channel: ContentChannel
  format: ContentFormat
  status: ContentStatus
  productionStage: ProductionStage | null
  scheduledAt: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CalendarTask {
  id: string
  workspaceId: string
  contentId: string | null
  title: string
  dueAt: string
  reminderMinutesBefore: number | null
  completed: boolean
  createdAt: string
  updatedAt: string
  content?: Pick<Content, 'id' | 'title' | 'channel' | 'format' | 'status'> | null
}

export interface CalendarPayload {
  tasks: CalendarTask[]
  scheduledContents: Content[]
}

export interface StatsCounts {
  ideas: number
  pendingContents: number
  publishedContents: number
  totalContents: number
  pendingTasks?: number
}

export interface CountByChannel {
  channel: ContentChannel
  count: number
}

export interface CountByFormat {
  format: ContentFormat
  count: number
}

export interface StatsPayload {
  counts: StatsCounts
  byChannel: CountByChannel[]
  byFormat: CountByFormat[]
  byStage: Record<ProductionStage, number>
}

export interface PromoteIdeaResult {
  idea: Idea
  content: Content
}

export interface ContentFilters {
  workspaceId: string
  status?: ContentStatus
  channel?: ContentChannel
  format?: ContentFormat
  q?: string
}

export interface CreateContentInput {
  workspaceId: string
  title: string
  summary?: string | null
  channel: ContentChannel
  format: ContentFormat
  status: ContentStatus
  productionStage?: ProductionStage | null
  scheduledAt?: string | null
}

export interface UpdateContentInput {
  title?: string
  summary?: string | null
  channel?: ContentChannel
  format?: ContentFormat
  status?: ContentStatus
  productionStage?: ProductionStage | null
  scheduledAt?: string | null
  publishedAt?: string | null
}

export interface CreateIdeaInput {
  workspaceId: string
  rawText: string
  title?: string
  notes?: string
}

export interface UpdateIdeaInput {
  title?: string
  notes?: string
  status?: IdeaStatus
  rawText?: string
}

export interface PromoteIdeaInput {
  channel: ContentChannel
  format: ContentFormat
  title?: string
  summary?: string
}

export interface CreateTaskInput {
  workspaceId: string
  title: string
  dueAt: string
  reminderMinutesBefore?: number | null
  contentId?: string | null
}

export interface UpdateTaskInput {
  title?: string
  dueAt?: string
  completed?: boolean
  reminderMinutesBefore?: number | null
}

export interface UpdateWorkspaceInput {
  name?: string
  plan?: WorkspacePlan
  timezone?: string
}
