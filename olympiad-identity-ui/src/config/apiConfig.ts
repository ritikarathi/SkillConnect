/**
 * Base URLs of the backend services.
 *
 * Both values are read from Vite environment variables so a deployment can
 * point the frontend at other hosts without a code change. Nothing secret is
 * ever placed in an environment variable that reaches the browser.
 *
 *  - `VITE_IDENTITY_API_URL` - Identity Service (http://localhost:8080)
 *  - `VITE_COURSE_API_URL`    - Course Service    (http://localhost:8081)
 *
 * `VITE_API_BASE_URL` is the original name of the Identity Service variable and
 * is still honoured, so existing `.env.local` files keep working.
 */

const env = import.meta.env as ImportMetaEnv & {
  VITE_IDENTITY_API_URL?: string
  VITE_COURSE_API_URL?: string
  VITE_API_BASE_URL?: string
}

function readUrl(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed.replace(/\/+$/, '') : fallback
}

/** Base URL of the Identity Service. */
export const IDENTITY_API_BASE_URL: string = readUrl(
  env.VITE_IDENTITY_API_URL,
  readUrl(env.VITE_API_BASE_URL, 'http://localhost:8080'),
)

/** Base URL of the Course Service. */
export const COURSE_API_BASE_URL: string = readUrl(
  env.VITE_COURSE_API_URL,
  'http://localhost:8081',
)
