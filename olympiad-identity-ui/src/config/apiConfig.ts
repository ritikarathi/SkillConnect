
export interface ServiceEndpoint {
  baseUrl: string
  pathPrefix: string
  configurationError: string | null
}

export interface ApiEnvironment {
  VITE_IDENTITY_API_URL?: string
  VITE_COURSE_API_URL?: string
  VITE_STUDENT_API_URL?: string
  VITE_API_GATEWAY_URL?: string
  VITE_USE_API_GATEWAY?: string
  VITE_API_BASE_URL?: string
  VITE_USE_DEV_PROXY?: string
  VITE_GATEWAY_IDENTITY_PATH?: string
  VITE_GATEWAY_COURSE_PATH?: string
  VITE_GATEWAY_STUDENT_PATH?: string
}

export interface ApiConfiguration {
  useGateway: boolean
  gatewayUrl: string
  identity: ServiceEndpoint
  course: ServiceEndpoint
  student: ServiceEndpoint
}

const API_PATH = {
  identity: '/api/auth',
  course: '/api/courses',
  student: '/api/students',
} as const

function normalizeBaseUrl(value?: string): string {
  return (value ?? '').trim().replace(/\/+$/, '')
}

function normalizePathPrefix(value?: string): string {
  const trimmed = (value ?? '').trim()

  if (!trimmed || trimmed === '/') {
    return ''
  }

  const withLeadingSlash = trimmed.startsWith('/')
    ? trimmed
    : `/${trimmed}`

  return withLeadingSlash.replace(/\/+$/, '')
}

function isEnabled(value?: string): boolean {
  return value?.trim().toLowerCase() === 'true'
}

function createEndpoint(
  baseUrl: string,
  pathPrefix: string,
  apiPath: string,
): ServiceEndpoint {
  if (!baseUrl) {
    return {
      baseUrl: '',
      pathPrefix,
      configurationError: 'The API base URL is not configured.',
    }
  }

  // Prevent duplicated API paths such as:
  // baseURL + /api/auth + /api/auth/login
  if (
    pathPrefix === apiPath ||
    pathPrefix.endsWith(apiPath)
  ) {
    return {
      baseUrl,
      pathPrefix,
      configurationError:
        `The gateway prefix "${pathPrefix}" duplicates the API path "${apiPath}". ` +
        'Leave the gateway prefix empty when the gateway routes the original API path.',
    }
  }

  return {
    baseUrl,
    pathPrefix,
    configurationError: null,
  }
}

export function resolveApiConfiguration(
  env: ApiEnvironment,
): ApiConfiguration {
  const useGateway = isEnabled(env.VITE_USE_API_GATEWAY)

  const gatewayUrl = normalizeBaseUrl(
    env.VITE_API_GATEWAY_URL || 'http://localhost:8088',
  )

  const legacyBaseUrl = normalizeBaseUrl(env.VITE_API_BASE_URL)
  const useDevProxy = isEnabled(env.VITE_USE_DEV_PROXY)

  if (useGateway) {
    // GatewayRoutesConfig forwards the original /api/... path.
    // Therefore the service path prefixes should normally be empty.
    return {
      useGateway: true,
      gatewayUrl,
      identity: createEndpoint(
        gatewayUrl,
        normalizePathPrefix(env.VITE_GATEWAY_IDENTITY_PATH),
        API_PATH.identity,
      ),
      course: createEndpoint(
        gatewayUrl,
        normalizePathPrefix(env.VITE_GATEWAY_COURSE_PATH),
        API_PATH.course,
      ),
      student: createEndpoint(
        gatewayUrl,
        normalizePathPrefix(env.VITE_GATEWAY_STUDENT_PATH),
        API_PATH.student,
      ),
    }
  }

  return {
    useGateway: false,
    gatewayUrl,
    identity: createEndpoint(
      normalizeBaseUrl(env.VITE_IDENTITY_API_URL) ||
        legacyBaseUrl ||
        (useDevProxy ? '/__api/identity' : 'http://localhost:8080'),
      '',
      API_PATH.identity,
    ),
    course: createEndpoint(
      normalizeBaseUrl(env.VITE_COURSE_API_URL) ||
        legacyBaseUrl ||
        (useDevProxy ? '/__api/course' : 'http://localhost:8081'),
      '',
      API_PATH.course,
    ),
    student: createEndpoint(
      normalizeBaseUrl(env.VITE_STUDENT_API_URL) ||
        legacyBaseUrl ||
        (useDevProxy ? '/__api/student' : 'http://localhost:8082'),
      '',
      API_PATH.student,
    ),
  }
}

const env: ApiEnvironment = {
  VITE_IDENTITY_API_URL: import.meta.env.VITE_IDENTITY_API_URL,
  VITE_COURSE_API_URL: import.meta.env.VITE_COURSE_API_URL,
  VITE_STUDENT_API_URL: import.meta.env.VITE_STUDENT_API_URL,
  VITE_API_GATEWAY_URL: import.meta.env.VITE_API_GATEWAY_URL,
  VITE_USE_API_GATEWAY: import.meta.env.VITE_USE_API_GATEWAY,
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
  VITE_USE_DEV_PROXY: import.meta.env.DEV ? 'true' : undefined,
  VITE_GATEWAY_IDENTITY_PATH: import.meta.env.VITE_GATEWAY_IDENTITY_PATH,
  VITE_GATEWAY_COURSE_PATH: import.meta.env.VITE_GATEWAY_COURSE_PATH,
  VITE_GATEWAY_STUDENT_PATH: import.meta.env.VITE_GATEWAY_STUDENT_PATH,
}

export const apiConfiguration: ApiConfiguration =
  resolveApiConfiguration(env)

export const configurationIssues = [
  apiConfiguration.identity.configurationError,
  apiConfiguration.course.configurationError,
  apiConfiguration.student.configurationError,
].filter((issue): issue is string => issue !== null)

export const configurationWarnings: string[] = apiConfiguration.useGateway
  ? [
      'Gateway mode is enabled. Admin and RBAC test endpoints may require additional gateway routes if your frontend uses them.',
      'Course listing requests require the appropriate permissions, such as COURSE_READ.',
    ]
  : []

// Temporary diagnostic output: remove after confirming the configuration.
if (import.meta.env.DEV) {
  console.info('[API Gateway Debug]', apiConfiguration)
}
