/**
 * Types mirroring the Course Service DTOs.
 * Source of truth: com.olympiad.course.dto.CourseRequest,
 * com.olympiad.course.dto.CourseResponse, com.olympiad.course.entity.CourseStatus
 * and the Spring Data `Page` wrapper returned by GET /api/courses.
 */

/** `CourseStatus` - the lifecycle of a course. */
export const COURSE_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const

export type CourseStatus = (typeof COURSE_STATUSES)[number]

/** `CourseRequest` - body of POST /api/courses and PUT /api/courses/{id}. */
export interface CourseRequest {
  code: string
  title: string
  description?: string
  subject: string
  gradeLevel: string
  status: CourseStatus
}

/** `CourseResponse` - returned by every course endpoint. */
export interface Course {
  id: string
  code: string
  title: string
  description: string | null
  subject: string
  gradeLevel: string
  status: CourseStatus
  createdAt: string
  updatedAt: string
}

/**
 * The Spring Data page wrapper returned by GET /api/courses. Only the fields
 * the interface actually uses are modelled.
 */
export interface CoursePage {
  content: Course[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  numberOfElements: number
  first: boolean
  last: boolean
  empty: boolean
}

/** Query parameters accepted by GET /api/courses. */
export interface CourseQuery {
  status?: CourseStatus | ''
  subject?: string
  page?: number
  size?: number
}

export function isCourseStatus(value: unknown): value is CourseStatus {
  return (
    typeof value === 'string' &&
    (COURSE_STATUSES as readonly string[]).includes(value)
  )
}
