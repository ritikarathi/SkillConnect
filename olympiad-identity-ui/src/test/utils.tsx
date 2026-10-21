import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import type { Mocked } from 'vitest'

import { AuthProvider } from '../auth/AuthProvider'
import { setSession } from '../auth/tokenStorage'
import { AppRoutes } from '../routes/AppRoutes'
import { ThemeProvider } from '../theme/ThemeProvider'
import type { AuthApi } from '../api/authApi'
import type {
  AuthResponse,
  AuthUserProfile,
  CurrentAuthoritiesResponse,
} from '../types/auth'

export type MockedAuthApi = Mocked<AuthApi>

export const TEST_TOKEN = 'test.access.token'

export const TEST_PROFILE: AuthUserProfile = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'learner@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  roles: ['STUDENT'],
}

export const ADMIN_PROFILE: AuthUserProfile = {
  id: '22222222-2222-2222-2222-222222222222',
  email: 'admin@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  roles: ['ADMIN'],
}

/** Authorities of an account that may only read courses. */
export const STUDENT_AUTHORITIES: CurrentAuthoritiesResponse = {
  subject: TEST_PROFILE.email,
  authorities: ['COURSE_READ', 'ROLE_STUDENT'],
}

/** Authorities of an account that may manage courses. */
export const COURSE_MANAGER_AUTHORITIES: CurrentAuthoritiesResponse = {
  subject: 'manager@example.com',
  authorities: [
    'COURSE_CREATE',
    'COURSE_DELETE',
    'COURSE_READ',
    'COURSE_UPDATE',
    'ROLE_COURSE_MANAGER',
  ],
}

export function createAuthResponse(
  overrides: Partial<AuthResponse> = {},
): AuthResponse {
  return {
    accessToken: TEST_TOKEN,
    tokenType: 'Bearer',
    expiresIn: 3600,
    user: TEST_PROFILE,
    ...overrides,
  }
}

export function createFakeAuthApi(
  overrides: Partial<MockedAuthApi> = {},
): MockedAuthApi {
  return {
    register: vi.fn(async () => createAuthResponse()),
    login: vi.fn(async () => createAuthResponse()),
    me: vi.fn(async () => TEST_PROFILE),
    permissions: vi.fn(async () => STUDENT_AUTHORITIES),
    ...overrides,
  }
}

/** Simulates a browser that already holds a valid token for the session. */
export function seedSession(token: string = TEST_TOKEN): void {
  setSession({
    accessToken: token,
    tokenType: 'Bearer',
    expiresAt: Date.now() + 60 * 60 * 1000,
  })
}

export interface RenderAppOptions {
  api?: MockedAuthApi
  route?: string
  /** Initial theme preference, defaults to "system". */
  theme?: 'light' | 'dark' | 'system'
}

/** Renders the full routed application with an injectable auth API. */
export function renderApp(options: RenderAppOptions = {}) {
  const api = options.api ?? createFakeAuthApi()
  const route = options.route ?? '/'
  const result = render(
    <ThemeProvider initialPreference={options.theme}>
      <AuthProvider api={api}>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>,
  )
  return { ...result, api }
}

export function renderWithProviders(
  ui: ReactElement,
  options: RenderAppOptions = {},
) {
  const api = options.api ?? createFakeAuthApi()
  const route = options.route ?? '/'
  const result = render(
    <ThemeProvider initialPreference={options.theme}>
      <AuthProvider api={api}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthProvider>
    </ThemeProvider>,
  )
  return { ...result, api }
}
