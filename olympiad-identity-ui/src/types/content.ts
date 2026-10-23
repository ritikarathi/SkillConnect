/**
 * Types mirroring the Content Service DTOs.
 * Source of truth: com.olympiad.content.dto.LessonResponse,
 * com.olympiad.content.dto.CreateLessonRequest,
 * com.olympiad.content.dto.UpdateLessonRequest,
 * com.olympiad.content.dto.ContentResourceResponse,
 * com.olympiad.content.dto.CreateContentResourceRequest,
 * com.olympiad.content.entity.LessonStatus and
 * com.olympiad.content.entity.ContentResourceType.
 */

/** `LessonStatus` - the lifecycle of a lesson. */
export const LESSON_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const

export type LessonStatus = (typeof LESSON_STATUSES)[number]

export function isLessonStatus(value: unknown): value is LessonStatus {
  return (
    typeof value === 'string' &&
    (LESSON_STATUSES as readonly string[]).includes(value)
  )
}

/** `ContentResourceType` - the type of a content resource attached to a lesson. */
export const CONTENT_RESOURCE_TYPES = ['PDF', 'VIDEO', 'AUDIO', 'LINK', 'FILE'] as const

export type ContentResourceType = (typeof CONTENT_RESOURCE_TYPES)[number]

export function isContentResourceType(value: unknown): value is ContentResourceType {
  return (
    typeof value === 'string' &&
    (CONTENT_RESOURCE_TYPES as readonly string[]).includes(value)
  )
}

/** `CreateLessonRequest` - body of POST /api/content/lessons. */
export interface CreateLessonRequest {
  courseId: string
  title: string
  description?: string | null
  status?: LessonStatus
}

/** `UpdateLessonRequest` - body of PUT /api/content/lessons/{id}. */
export interface UpdateLessonRequest {
  title?: string
  description?: string | null
  status?: LessonStatus
}

/** `LessonResponse` - returned by every lesson endpoint. */
export interface Lesson {
  id: string
  courseId: string
  title: string
  description: string | null
  status: LessonStatus
  createdAt: string
  updatedAt: string
}

/** `ContentResourceResponse` - returned by content resource endpoints. */
export interface ContentResource {
  id: string
  lessonId: string
  name: string
  type: ContentResourceType
  storageKey: string
  storageUrl: string | null
  sizeBytes: number | null
  uploadedAt: string | null
}

/** `CreateContentResourceRequest` - body of POST /api/content/resources. */
export interface CreateContentResourceRequest {
  lessonId: string
  name: string
  type: ContentResourceType
  storageKey: string
  storageUrl?: string | null
  sizeBytes?: number | null
}

/** The page wrapper returned by GET /api/content/lessons. */
export interface LessonPage {
  content: Lesson[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  numberOfElements: number
  first: boolean
  last: boolean
  empty: boolean
}

/** Query parameters accepted by GET /api/content/lessons. */
export interface LessonQuery {
  courseId?: string
  status?: LessonStatus | ''
  page?: number
  size?: number
}

/** Query parameters accepted by GET /api/content/resources. */
export interface ContentResourceQuery {
  lessonId?: string
  type?: ContentResourceType | ''
  page?: number
  size?: number
}

/** The page wrapper returned by GET /api/content/resources. */
export interface ContentResourcePage {
  content: ContentResource[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  numberOfElements: number
  first: boolean
  last: boolean
  empty: boolean
}
