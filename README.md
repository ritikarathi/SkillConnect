# SkillConnect

SkillConnect is an online training platform. Students can browse published courses, search by title or subject, view course details, and enroll. Administrators use a separate panel to manage courses and platform access.

## Features

- Student registration, sign-in, profile, course catalogue, enrollment, and “My Courses” pages.
- Course catalogue shows published courses only. Search supports partial matches; “maths” also matches “Mathematics”.
- Admin panel for viewing and managing courses, with access controlled by Identity Service roles and permissions.
- Spring Boot services for identity, courses, student profiles/enrollments, and learning content.

## Live demo

- Website: https://skillconnect-bm7i.onrender.com
- Register a new account to try the student flow. New accounts are student accounts. Administrator access is not shared publicly.
- The site runs on free hosting. If it has been idle, the first load can take one to two minutes while the services wake up.

## Services

| App or service | Local address | Purpose |
| --- | --- | --- |
| React app (Vite) | `http://localhost:5173` | Student and admin interface |
| Identity Service | `http://localhost:8080` | Accounts, login, JWT, roles, permissions |
| Course Service | `http://localhost:8081` | Course catalogue and course management |
| Student Service | `http://localhost:8082` | Student profiles and enrollments; forwards course reads |
| Content Service | `http://localhost:8083` | Lessons and learning resources (optional for the core course flows) |
| API Gateway | `http://localhost:8088` | Gateway configuration; direct service URLs are the default for local development |
| PostgreSQL | `localhost:5432` | Service databases |

## Requirements

- Java 21
- Node.js 20+ and npm
- Docker Desktop with its engine running, or a local PostgreSQL installation
- Maven (the repository’s Maven wrapper files are incomplete; use installed `mvn`)

## Local setup

### 1. Start PostgreSQL

The services use separate databases. The following starts a local PostgreSQL 16 container with the development credentials used by the service configuration:

```powershell
docker run --name skillconnect-postgres `
  -e POSTGRES_DB=olympiad_identity `
  -e POSTGRES_USER=olympiad_user `
  -e POSTGRES_PASSWORD=olympiad_password_2026 `
  -p 5432:5432 `
  -v skillconnect-postgres-data:/var/lib/postgresql/data `
  --restart unless-stopped -d postgres:16
```

Create the other databases once:

```powershell
docker exec skillconnect-postgres psql -U olympiad_user -d postgres -c "CREATE DATABASE olympiad_course"
docker exec skillconnect-postgres psql -U olympiad_user -d postgres -c "CREATE DATABASE student_db"
```

The Identity, Course, and Student services apply their migrations or create their tables on startup. Keep local database credentials out of source control.

### 2. Set a shared development JWT key

Identity and Course use `JWT_SECRET`; Student uses `JWT_SECRET_B64`. Set both to the same Base64-encoded key of at least 32 bytes. Use the same value in each service terminal. For this machine, set the Java timezone to UTC so PostgreSQL accepts connections:

```powershell
$env:JWT_SECRET = '<local Base64 key>'
$env:JWT_SECRET_B64 = $env:JWT_SECRET
$env:JAVA_TOOL_OPTIONS = '-Duser.timezone=UTC'
```

Do not commit a real or production signing key. In production, store secrets in a secret manager and use a separate key.

### 3. Start the backend services

Open a separate PowerShell terminal for each service, set the shared JWT variables above, then run:

```powershell
cd identity-service
mvn spring-boot:run
```

```powershell
cd course-service
mvn spring-boot:run
```

```powershell
cd student-service
mvn spring-boot:run
```

The Content Service is optional for browsing and enrolling in courses. It also needs S3-compatible storage settings; see `content-service/src/main/resources/application.yaml` before starting it.

### 4. Start the React app

```powershell
cd olympiad-identity-ui
npm ci
npm run dev
```

Open the URL Vite prints, normally `http://localhost:5173`. In development, Vite proxies API requests to the local services to avoid browser CORS errors. The proxy is for local development; deployed hosting needs a configured same-origin gateway or correct backend CORS settings.

The frontend can also use service URLs from an untracked `.env.local` file. See `olympiad-identity-ui/.env.example`. Restart Vite after changing environment variables.

## Using SkillConnect

- **Students:** Register at `/register`, sign in, browse `/courses`, and enroll in published courses. `/student/courses` lists your enrollments.
- **Administrators:** Sign in with an account assigned the `ADMIN` role, then open `/admin/courses` to view, add, update, or delete courses. The admin dashboard is `/admin/dashboard`.
- **Publishing:** Draft courses are hidden from the student catalogue. Change a course status to `PUBLISHED` in the Admin Panel to make it available for enrollment.

The current local development database contains a demo administrator:

| Username | Password | Internal email |
| --- | --- | --- |
| `ADMIN` | `1234` | `admin@skillconnect.local` |

This shortcut is development-only and is not created by fresh database migrations. Do not reuse these credentials outside the local demo. Fresh databases need an admin account and role permissions configured in Identity Service.

## API overview

| Action | Service endpoint |
| --- | --- |
| Register / log in | Identity: `POST /api/auth/register`, `POST /api/auth/login` |
| Read current roles and permissions | Identity: `GET /api/auth/permissions` |
| Browse published courses | Student: `GET /api/courses` |
| Enroll / list my enrollments | Student: `POST /api/enrollments`, `GET /api/enrollments/me` |
| Add / update / remove courses | Course: `POST /api/courses`, `PUT /api/courses/{id}`, `DELETE /api/courses/{id}` |

Course management is protected by `COURSE_READ`, `COURSE_CREATE`, `COURSE_UPDATE`, and `COURSE_DELETE`. The local demo ADMIN role has all permissions currently defined across the services. Student accounts receive course-read permission so the Student Service can ask the Course Service for published courses.

## Frontend commands

Run these from `olympiad-identity-ui`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite |

## Deployment (Render and Aiven)

The live site runs on free tiers: the React app as a Render Static Site, each Spring Boot service as a Render Web Service built from its Dockerfile, and PostgreSQL on Aiven. For a single-server setup with Docker Compose, see `DEPLOYMENT.md`.

1. **Database (Aiven):** create a free PostgreSQL service and three databases: `olympiad_identity`, `olympiad_course` and `student_db`. Use `?sslmode=require` at the end of each JDBC URL.
2. **Backend services (Render):** create one Web Service per backend (Docker, root directory = the service folder, health check path left empty). Set `PORT` (8080 identity, 8081 course, 8082 student) and `SERVER_ADDRESS=0.0.0.0` so Render detects the port.
3. **Environment variables (names only):**
   - Identity: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSWORD_HASH`, `CORS_ALLOWED_ORIGINS`
   - Course: `COURSE_DATABASE_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `IDENTITY_SERVICE_URL`, `CORS_ALLOWED_ORIGINS`
   - Student: `STUDENT_DATABASE_URL`, `STUDENT_DATABASE_USERNAME`, `STUDENT_DB_PASSWORD`, `JWT_SECRET_B64`, `COURSE_SERVICE_BASE_URL`, `CORS_ALLOWED_ORIGINS`
   - All three: `SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=3` (the Aiven free plan allows about 20 connections) and `JAVA_TOOL_OPTIONS=-Duser.timezone=UTC -Xmx300m`
   - The same JWT secret value is used by all three services.
4. **Frontend (Render Static Site):** root directory `olympiad-identity-ui`, build command `npm ci && npx vite build`, publish directory `dist`. Set `VITE_IDENTITY_API_URL`, `VITE_COURSE_API_URL` and `VITE_STUDENT_API_URL` to the three service URLs (no port, no trailing slash). Add a rewrite rule from `/*` to `/index.html`.
5. **CORS:** set `CORS_ALLOWED_ORIGINS` on all three backends to the website address (no trailing slash). Several origins can be given as a comma separated list.

Notes:

- After pushing changes, redeploy the affected service from the Render dashboard (Manual Deploy).
- The Render build skips the TypeScript type check because of existing type errors in `src/api/contentApi.ts`. The content service is not part of this deployment.
- Free Render services sleep after about 15 minutes without traffic, and the Aiven free database can power off when idle.

## Troubleshooting

- **Identity or Student Service unreachable:** Confirm the service is running on ports 8080 or 8082 and PostgreSQL is healthy on 5432.
- **Course catalogue returns 403:** Check the signed-in account’s `COURSE_READ` permission. Student Service forwards the bearer token to Course Service.
- **No course appears in the catalogue:** The catalogue only includes `PUBLISHED` courses; drafts remain visible in the Admin Panel.
- **Admin screen says Access Denied:** Sign in with an account assigned the `ADMIN` role and the required permissions.
- **Browser reports a network/CORS error:** Use the Vite development server and its local proxy, or configure CORS/gateway routing for your deployed frontend origin.

## Repository layout

```text
Academy/
├── api-gateway/
├── content-service/
├── course-service/
├── identity-service/
├── olympiad-identity-ui/
└── student-service/
```
