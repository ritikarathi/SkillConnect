import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'

import { ApiError, networkError, timeoutError, toApiError } from './errors'
import { getAccessToken } from '../auth/tokenStorage'
import { apiConfiguration, type ServiceEndpoint } from '../config/apiConfig'

/**
 * Central HTTP layer.
 *
 * The application talks to three backend services that run on different origins:
 * the Identity Service (authentication, profile, authorities), the Course
 * Service (courses) and the Student Service (student profiles, course
 * catalogue, enrollments). All of them are stateless and expect the same
 * bearer token, so a single factory builds one Axios instance per service and
 * every instance applies the identical rules:
 *
 *  - the bearer token is only attached to requests that go to the origin of
 *    that instance, never to a third party,
 *  - public endpoints never carry a token,
 *  - every error body is normalised into one {@link ApiError},
 *  - a 401 on an authenticated request triggers the global session reset,
 *  - a misconfigured endpoint fails with a readable configuration message
 *    instead of contacting an unknown host.
 */

const DEFAULT_TIMEOUT_MS = 15000

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

/**
 * Registers the callback invoked when a backend answers 401 for a request that
 * carried a bearer token. The auth provider uses it to clear the session.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

/** Public endpoints of the Identity Service that must not carry a token. */
const PUBLIC_PATHS = ['/api/auth/login', '/api/auth/register']

function apiOrigin(baseUrl: string): string | null {
  try {
    return new URL(baseUrl).origin
  } catch {
    return null
  }
}

function resolveOrigin(
  config: InternalAxiosRequestConfig,
  baseUrl: string,
): string | null {
  const base = config.baseURL ?? baseUrl
  try {
    return new URL(config.url ?? '', base).origin
  } catch {
    return null
  }
}

function isAuthenticatedRequest(config: InternalAxiosRequestConfig): boolean {
  const headers = config.headers
  if (!headers) {
    return false
  }
  const value =
    typeof headers.get === 'function'
      ? headers.get('Authorization')
      : (headers as unknown as Record<string, unknown>)['Authorization']
  return typeof value === 'string' && value.length > 0
}

function requestPath(
  config: InternalAxiosRequestConfig,
  baseUrl: string,
): string | null {
  const base = config.baseURL ?? baseUrl
  try {
    return new URL(config.url ?? '', base).pathname
  } catch {
    return null
  }
}

export interface ApiClientOptions {
  /** Human readable name of the service, used in error messages. */
  serviceName: string
  /** Paths that must never receive the bearer token. */
  publicPaths?: readonly string[]
}

/**
 * Builds an Axios instance for one backend service.
 */
export function createApiClient(
  endpoint: ServiceEndpoint,
  options: ApiClientOptions,
): AxiosInstance {
  const publicPaths = options.publicPaths ?? []
  const baseUrl = endpoint.baseUrl

  const client: AxiosInstance = axios.create({
    baseURL: `${baseUrl}${endpoint.pathPrefix}`,
    timeout: DEFAULT_TIMEOUT_MS,
    withCredentials: false,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  })

  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    if (endpoint.configurationError) {
      return Promise.reject(
        new ApiError({
          status: 0,
          code: 'CONFIGURATION_ERROR',
          isNetworkError: true,
          message: endpoint.configurationError,
        }),
      )
    }

    const token = getAccessToken()
    if (!token) {
      return config
    }

    // The token is only ever sent to the origin this client is bound to.
    const origin = resolveOrigin(config, baseUrl)
    const target = apiOrigin(baseUrl)
    if (origin && target && origin !== target) {
      return config
    }

    const path = requestPath(config, baseUrl)
    if (path && publicPaths.includes(path)) {
      return config
    }

    config.headers.set('Authorization', `Bearer ${token}`)
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (!axios.isAxiosError(error)) {
        return Promise.reject(error)
      }

      const axiosError = error as AxiosError
      const config = axiosError.config

      if (!axiosError.response) {
        const isTimeout =
          axiosError.code === AxiosError.ECONNABORTED ||
          axiosError.code === AxiosError.ETIMEDOUT
        return Promise.reject(
          isTimeout
            ? timeoutError(options.serviceName)
            : networkError(options.serviceName, baseUrl),
        )
      }

      const { status, data } = axiosError.response
      const apiError = toApiError(status, data)

      if (status === 401 && config && isAuthenticatedRequest(config)) {
        unauthorizedHandler?.()
      }

      return Promise.reject(apiError)
    },
  )

  return client
}

/** Base URL of the Identity Service. */
export const API_BASE_URL: string = apiConfiguration.identity.baseUrl

/** Client for the Identity Service (http://localhost:8080 by default). */
export const apiClient: AxiosInstance = createApiClient(apiConfiguration.identity, {
  serviceName: 'Identity Service',
  publicPaths: PUBLIC_PATHS,
})

/**
 * Client for the Course Service (http://localhost:8081 by default). It uses the
 * same bearer token as the Identity Service: both services validate the token
 * with the same signing key.
 */
export const courseClient: AxiosInstance = createApiClient(apiConfiguration.course, {
  serviceName: 'Course Service',
})

/**
 * Client for the Student Service (http://localhost:8082 by default). It owns
 * the student profile, the student facing course catalogue and the enrollments.
 */
export const studentClient: AxiosInstance = createApiClient(apiConfiguration.student, {
  serviceName: 'Student Service',
})

export type ApiRequestOptions = AxiosRequestConfig

export function toApiErrorSafe(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }
  return new ApiError({
    status: 0,
    message:
      'An unexpected error occurred while talking to the backend service.',
  })
}
