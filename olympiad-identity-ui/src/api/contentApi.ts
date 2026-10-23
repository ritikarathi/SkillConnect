import { contentClient } from './client'
import type {
  CreateLessonRequest,
  UpdateLessonRequest,
  Lesson,
  LessonPage,
  LessonQuery,
  ContentResource,
  ContentResourcePage,
  CreateContentResourceRequest,
  ContentResourceQuery,
} from '../types/content'

/**
 * Endpoints of `ContentController` (com.olympiad.content.controller.ContentController).
 * All paths are relative to the Content Service base URL.
 */
export interface ContentApi {
  /** GET /api/content/lessons - requires the authority LESSON_READ. */
  list(query?: LessonQuery): Promise<LessonPage>
  /** GET /api/content/lessons/{id} - requires the authority LESSON_READ. */
  get(id: string): Promise<Lesson>
  /** POST /api/content/lessons - requires the authority LESSON_CREATE. */
  create(payload: CreateLessonRequest): Promise<Lesson>
  /** PUT /api/content/lessons/{id} - requires the authority LESSON_UPDATE. */
  update(id: string, payload: UpdateLessonRequest): Promise<Lesson>
  /** DELETE /api/content/lessons/{id} - requires the authority LESSON_DELETE. */
  remove(id: string): Promise<void>
  /** GET /api/content/lessons/{lessonId}/resources - requires the authority LESSON_READ. */
  listResources(
    lessonId: string,
    query?: ContentResourceQuery,
  ): Promise<ContentResourcePage>
  /** GET /api/content/lessons/{lessonId}/resources/{resourceId} - requires the authority LESSON_READ. */
  getResource(lessonId: string, resourceId: string): Promise<ContentResource>
  /** POST /api/content/resources - requires the authority LESSON_CREATE. */
  createResource(payload: CreateContentResourceRequest): Promise<ContentResource>
}

/** The Content Service rejects a page size that is not between 1 and 100. */
const MAX_PAGE_SIZE = 100

/**
 * The page wrapper of the Content Service uses `number` (Spring Data style)
 * while other services use `page`. Both are normalised into LessonPage.
 */
interface RawPage {
  content?: unknown
  number?: unknown
  size?: unknown
  totalElements?: unknown
  totalPages?: unknown
  numberOfElements?: unknown
  first?: boolean
  last?: boolean
  empty?: boolean
}

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function normalizeSize(size?: number): number {
  if (typeof size !== 'number' || size <= 0 || size > MAX_PAGE_SIZE) {
    return 10
  }
  return size
}

function normalizeLessonPage(raw: RawPage): LessonPage {
  return {
    content: Array.isArray(raw.content) ? (raw.content as Lesson[]) : [],
    totalElements: readNumber(raw.totalElements, 0),
    totalPages: readNumber(raw.totalPages, 0),
    number: readNumber(raw.number, 0),
    size: readNumber(raw.size, 0),
    numberOfElements: readNumber(raw.numberOfElements, 0),
    first: raw.first === true,
    last: raw.last === true,
    empty: raw.empty === true,
  }
}

function normalizeContentResourcePage(
  raw: RawPage,
): ContentResourcePage {
  return {
    content: Array.isArray(raw.content) ? (raw.content as ContentResource[]) : [],
    totalElements: readNumber(raw.totalElements, 0),
    totalPages: readNumber(raw.totalPages, 0),
    number: readNumber(raw.number, 0),
    size: readNumber(raw.size, 0),
    numberOfElements: readNumber(raw.numberOfElements, 0),
    first: raw.first === true,
    last: raw.last === true,
    empty: raw.empty === true,
  }
}

export const contentApi: ContentApi = {
  async list(query: LessonQuery = {}): Promise<LessonPage> {
    const params: Record<string, string | number> = {}

    if (query.courseId?.trim()) {
      params.courseId = query.courseId.trim()
    }
    if (query.status) {
      params.status = query.status
    }
    if (typeof query.page === 'number' && query.page >= 0) {
      params.page = query.page
    }
    if (typeof query.size === 'number' && query.size > 0) {
      params.size = normalizeSize(query.size)
    }

    const response = await contentClient.get<RawPage<Lesson>>(
      '/api/content/lessons',
      { params },
    )
    return normalizeLessonPage(response.data)
  },

  async get(id: string): Promise<Lesson> {
    const response = await contentClient.get<Lesson>(`/api/content/lessons/${id}`)
    return response.data
  },

  async create(payload: CreateLessonRequest): Promise<Lesson> {
    const response = await contentClient.post<Lesson>(
      '/api/content/lessons',
      payload,
    )
    return response.data
  },

  async update(id: string, payload: UpdateLessonRequest): Promise<Lesson> {
    const response = await contentClient.put<Lesson>(
      `/api/content/lessons/${id}`,
      payload,
    )
    return response.data
  },

  async remove(id: string): Promise<void> {
    await contentClient.delete(`/api/content/lessons/${id}`)
  },

  async listResources(
    lessonId: string,
    query: ContentResourceQuery = {},
  ): Promise<ContentResourcePage> {
    const params: Record<string, string | number> = {}

    if (query.lessonId?.trim()) {
      params.lessonId = query.lessonId.trim()
    }
    if (query.type?.trim()) {
      params.type = query.type.trim()
    }
    if (typeof query.page === 'number' && query.page >= 0) {
      params.page = query.page
    }
    if (typeof query.size === 'number' && query.size > 0) {
      params.size = normalizeSize(query.size)
    }

    const response = await contentClient.get<RawPage<ContentResource>>(
      `/api/content/lessons/${lessonId}/resources`,
      { params },
    )
    return normalizeContentResourcePage(response.data)
  },

  async getResource(lessonId: string, resourceId: string): Promise<ContentResource> {
    const response = await contentClient.get<ContentResource>(
      `/api/content/lessons/${lessonId}/resources/${resourceId}`,
    )
    return response.data
  },

  async createResource(
    payload: CreateContentResourceRequest,
  ): Promise<ContentResource> {
    const response = await contentClient.post<ContentResource>(
      `/api/content/resources`,
      payload,
    )
    return response.data
  },
}