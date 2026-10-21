# Olympiad Learning Academy - Identity Frontend

React + TypeScript frontend for the existing Spring Boot Identity Service.

The frontend consumes the **existing** Identity Service API. No backend
endpoint, DTO, role, token format, database object or migration was changed or
invented. Everything below was verified against the backend source code in
`D:\ws\identity-service` (and against the OpenAPI document that the service
publishes at `http://localhost:8080/v3/api-docs` when it is running).

---

## 1. Requirements

| Tool | Version |
| --- | --- |
| Node.js | 20 or newer (verified with Node 24.14.1) |
| npm | 10 or newer (verified with npm 11.10.0) |
| Identity Service | running on `http://localhost:8080` |

## 2. Getting started

```bash
cd D:\ws\olympiad-identity-ui
npm install
copy .env.example .env.local     # Windows PowerShell
npm run dev
```

The dev server starts on **http://localhost:5173**.

Production build and preview:

```bash
npm run build     # tsc -b && vite build  -> dist/
npm run preview   # serves the production build
```

## 3. Environment configuration

`.env.example` contains:

```
VITE_API_BASE_URL=http://localhost:8080
```

* The API base URL is read in `src/api/client.ts` from
  `import.meta.env.VITE_API_BASE_URL` and falls back to
  `http://localhost:8080` when the variable is missing.
* `.env.local` and `.env.*.local` are ignored by git (see `.gitignore`), so no
  endpoint or secret is ever committed.
* No secret belongs in the frontend. The Identity Service is the only holder of
  the JWT signing key.

## 4. Project structure

```
src/
  api/
    client.ts        Axios instance, base URL, bearer token, error normalisation
    authApi.ts       POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
    adminApi.ts      GET /api/admin/users|roles|permissions
    rbacApi.ts       GET /api/rbac-test/users|permission-management
    errors.ts        ApiError + mapping of the different backend error bodies
  auth/
    AuthContext.ts   context + types (AuthStatus, AuthContextValue)
    AuthProvider.tsx provider: login, register, logout, session restore, 401 reset
    useAuth.ts       hook to read the context
    ProtectedRoute.tsx  ProtectedRoute / PublicOnlyRoute / RequireRole
    roles.ts         role name helpers (ROLE_ prefix handling)
    tokenStorage.ts  the single place where the token is stored
  components/       Navbar, AppLayout, FormField, PasswordField, Alert, LoadingScreen
  pages/            LoginPage, RegisterPage, DashboardPage, ProfilePage, AdminPage,
                    UnauthorizedPage, NotFoundPage
  routes/           AppRoutes (React Router configuration)
  styles/           design tokens, layout, components, pages
  theme/            ThemeProvider, ThemeContext, themeStorage, useTheme
  types/            auth.ts - TypeScript mirrors of the backend DTOs
  validation/       Zod schemas that mirror the backend bean validation
  test/             setup + shared test helpers
```

## 5. Backend contract that this frontend uses

Discovered in `com.olympiad.identity.controller.*` and `com.olympiad.identity.dto.*`.

| Method | Path | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | public | `RegisterRequest` | `201` + `AuthResponse` |
| POST | `/api/auth/login` | public | `LoginRequest` | `200` + `AuthResponse` |
| GET | `/api/auth/me` | bearer | - | `200` + `AuthResponse.UserProfile` |
| GET | `/api/admin/users` | `USER_READ` | - | `200` + `UserResponse[]` |
| GET | `/api/admin/roles` | `PERMISSION_MANAGE` | - | `200` + `RoleResponse[]` |
| GET | `/api/admin/permissions` | `PERMISSION_MANAGE` | - | `200` + `PermissionResponse[]` |
| GET | `/api/rbac-test/users` | `USER_READ` | - | `200` + `{message, resource}` |
| GET | `/api/rbac-test/permission-management` | `PERMISSION_MANAGE` | - | `200` + `{message}` |

DTOs (exact field names of the backend records):

```jsonc
// RegisterRequest
{ "email": "string", "password": "string", "firstName": "string", "lastName": "string" }

// LoginRequest
{ "email": "string", "password": "string" }

// AuthResponse
{
  "accessToken": "string",
  "tokenType": "Bearer",
  "expiresIn": 3600,              // seconds
  "user": {
    "id": "uuid",
    "email": "string",
    "firstName": "string",
    "lastName": "string",
    "roles": ["STUDENT"]
  }
}
```

`GET /api/auth/me` returns the `user` object of `AuthResponse`
(`id`, `email`, `firstName`, `lastName`, `roles`). It does **not** contain the
account status, the email verification flag or the permissions, so the frontend
does not display them.

**Registration returns a full `AuthResponse` including a valid `accessToken`.**
The frontend therefore establishes the session directly after registration
(`src/pages/RegisterPage.tsx`); if a future backend version stops returning a
token, the page falls back to a success message and the login page.

### Error bodies that the client understands

`src/api/errors.ts` normalises all of these into one `ApiError`:

| Shape | Source |
| --- | --- |
| `{ timestamp, status, message }` | `ApiExceptionHandler` / `ResponseStatusException` (409 conflict, 401 invalid credentials, 403 inactive account, 404 …) |
| `{ error: "NOT_FOUND" \| "CONFLICT" \| "UNAUTHORIZED" \| "FORBIDDEN", message }` | `ApiExceptionHandler` |
| `{ error: "VALIDATION_FAILED", fields: { "<field>": "<message>" } }` | `MethodArgumentNotValidException` (HTTP 400) |
| `{ error: "UNAUTHORIZED", message }` | `JwtAuthenticationFilter` |
| empty body | Spring Security entry point (401) / access denied handler (403) |

Unknown or HTML bodies are replaced by a readable, non-leaking message. Stack
traces, internal server details and credentials are never shown or logged.

## 6. Authentication and token handling

The backend is stateless (`SessionCreationPolicy.STATELESS`), CSRF is disabled
and it returns the JWT in the JSON body. It sets **no cookie**, has **no
refresh endpoint** and **no logout/revocation endpoint**. A cookie based design
is therefore not possible without changing the backend, which is out of scope
for this task.

Implemented strategy (all of it isolated in `src/auth/tokenStorage.ts`):

1. The token is kept in memory inside the auth provider.
2. It is additionally mirrored into `sessionStorage` (key `ola.auth.session`)
   so that a page reload can restore the session. `sessionStorage` is scoped to
   the browser tab and is cleared when the tab is closed.
3. Every request to the configured API origin receives
   `Authorization: Bearer <token>`. Requests to a different origin never
   receive the token (checked in the request interceptor of
   `src/api/client.ts`).
4. The expiry time comes from the backend (`expiresIn`), not from a decoded
   JWT. The frontend never decodes the token and never derives authorization
   information from it. Roles and permissions are only taken from
   `GET /api/auth/me`.

### Limitations of this strategy

* Any script running on the same origin can read `sessionStorage`. A successful
  XSS can exfiltrate the token until it expires (1 hour by default,
  `security.jwt.expiration-ms`). Mitigation: strict CSP, HTTPS, short token
  lifetime.
* Logging out only deletes the token from the browser. Because the backend is
  stateless and offers no revocation endpoint, **the token stays valid on the
  server until it expires**. Revoking it would require a backend change
  (token blacklist or server side session), which this task does not perform.
* There is no refresh token. When the token expires, the API answers 401, the
  frontend clears the session and returns to the login page with a "session
  expired" notice.

### Behaviour on HTTP status codes

| Status | Frontend behaviour |
| --- | --- |
| 400 | Field errors are mapped onto the matching inputs, otherwise a readable message is shown. |
| 401 on a request **with** a token | Session is cleared, the user is redirected to `/login`, the internal return path is preserved, the login page shows "your session has expired". No redirect loop: the redirect is performed by the route guard, not imperatively. |
| 401 on login/register | Only the error message is shown, the session is untouched. |
| 403 | "Access denied" is displayed. The user stays signed in, the token is kept. |

## 7. Roles and RBAC

* The database seeds the roles `STUDENT`, `TEACHER`, `ADMIN`
  (`V2__seed_initial_rbac.sql`) and the permissions `USER_READ`, `USER_CREATE`,
  `USER_UPDATE`, `USER_DELETE`, `ROLE_ASSIGN`, `PERMISSION_MANAGE`.
* `AuthResponse.UserProfile.roles` contains the **raw role names without the
  `ROLE_` prefix** (`ADMIN`, `TEACHER`, `STUDENT`). The `ROLE_` prefix only
  exists inside the Spring Security authorities (`RbacAuthorityService`).
  `src/auth/roles.ts` compares against `ADMIN` / `TEACHER` / `STUDENT` and
  tolerates a prefixed variant.
* The navigation shows **Administration** only when the profile contains
  `ADMIN`. The dashboard shows the role list returned by the backend.
* The frontend guards are a usability feature only. The Identity Service
  remains the component that enforces authorization for every protected API
  (`@PreAuthorize("hasAuthority('USER_READ')")` and the JWT filter).
* Note: the seed migrations do not create any `role_permissions` rows. Until an
  administrator maps permissions to roles through the RBAC API, even an `ADMIN`
  account receives HTTP 403 on the admin endpoints. The admin page renders the
  "access denied" message in that case instead of failing silently.

## 8. Routes

| Route | Access |
| --- | --- |
| `/login` | public, redirects to `/dashboard` when already signed in |
| `/register` | public, redirects to `/dashboard` when already signed in |
| `/dashboard` | protected |
| `/profile` | protected |
| `/admin` | protected, additionally requires the `ADMIN` role |
| `/unauthorized` | public (shows the access denied message) |
| `*` | not found page |

While the session is restored the guard renders a loading screen, so the user
never sees a wrong redirect or a page flicker.

## 9. Theme (light / dark / system)

The interface supports three preferences: `light`, `dark` and `system`. The
toggle in the navbar cycles through them.

* The preference is stored in `localStorage` under the key `ola.theme`
  (`src/theme/themeStorage.ts`). `localStorage` is used, not `sessionStorage`,
  because the theme choice should survive the closing of the browser tab.
* `system` follows the operating system setting via
  `window.matchMedia('(prefers-color-scheme: dark)')` and updates live when the
  OS theme changes while the application is open.
* The resolved theme is written to `<html data-theme="...">` and to
  `document.documentElement.style.colorScheme`, so the browser renders native
  form controls and scrollbars in the matching colour.
* All colours are CSS custom properties in `src/styles/index.css`. The dark
  theme only redefines the tokens, so no component contains a hard coded colour
  and there is no flash of the wrong theme while the app boots.
* The preference contains no personal data and the theme is not related to the
  authentication state. Signing out does not change it.

## 10. CORS

The backend now carries a CORS configuration (added on request): a
`CorsConfigurationSource` bean in
`com.olympiad.identity.config.CorsConfig` for `/api/**` plus
`.cors(cors -> cors.configurationSource(corsConfigurationSource))` in the
existing filter chain. The JWT filter, the authorization rules, the RBAC
checks, the schema and the migrations are unchanged.

Allowed origins are configurable without a code change:

```yaml
app:
  cors:
    allowed-origins: ${CORS_ALLOWED_ORIGINS:http://localhost:5173}
```

Details, the verified request/response matrix and the frontend-only Vite proxy
alternative: [`docs/CORS.md`](docs/CORS.md).

## 11. Tests

```bash
npm run test        # single run
npm run test:watch  # watch mode
```

Vitest + React Testing Library. All HTTP traffic is mocked, no database and no
running backend is required.

Covered scenarios:

1. Login page renders - `src/pages/__tests__/LoginPage.test.tsx`
2. Registration page renders - `src/pages/__tests__/RegisterPage.test.tsx`
3. Required field validation - both page suites
4. Password confirmation validation - `RegisterPage.test.tsx`
5. Successful login stores the authentication state - `LoginPage.test.tsx`
6. Invalid login shows a useful error - `LoginPage.test.tsx`
7. Protected routes redirect unauthenticated users - `src/auth/__tests__/ProtectedRoute.test.tsx`
8. Authenticated users can open the dashboard - `ProtectedRoute.test.tsx`
9. Logout clears the authentication state - `ProtectedRoute.test.tsx`
10. HTTP 401 resets the session - `ProtectedRoute.test.tsx` and `src/api/__tests__/client.test.ts`
11. HTTP 403 shows access denied without logging out - `src/pages/__tests__/AdminPage.test.tsx` and `client.test.ts`
12. Role aware navigation reflects the real roles - `src/components/__tests__/Navbar.test.tsx`
13. The API client sends the bearer token - `client.test.ts`
14. Theme preference is stored, restored and applied - `src/theme/__tests__/theme.test.tsx`

## 12. Manual integration test

See [`docs/MANUAL_INTEGRATION_TEST.md`](docs/MANUAL_INTEGRATION_TEST.md).

## 13. Troubleshooting

| Symptom | Cause | Solution |
| --- | --- | --- |
| `Network Error` in the console, no request in the backend log | Backend not running or wrong port | Start the Identity Service, check `VITE_API_BASE_URL` |
| `Access to XMLHttpRequest at 'http://localhost:8080/api/auth/login' from origin 'http://localhost:5173' has been blocked by CORS policy` | The backend does not allow this origin (check `app.cors.allowed-origins` / `CORS_ALLOWED_ORIGINS` and restart the backend) | Add the exact origin the browser shows, see `docs/CORS.md` |
| `401` on `/api/auth/me` after a reload | The stored token expired or was signed with another secret | Sign in again; the frontend clears the session automatically |
| `403` on `/api/admin/**` | The role does not own `USER_READ` / `PERMISSION_MANAGE` | Assign the permission to the role with the RBAC API; the frontend keeps the session |
| `400` with `VALIDATION_FAILED` | The request did not match the bean validation | The field errors are shown next to the inputs |
| `409` on register | The email is already registered | The message of the backend is displayed |
| Empty page, no errors | `VITE_API_BASE_URL` missing | Create `.env.local` from `.env.example` and restart Vite |
