# Olympiad Learning Academy

A learning-platform project currently containing a React web application and two Spring Boot microservices:

- **Identity Service** — authentication, users, roles, permissions, and JWT-based access.
- **Course Service** — course/subject/grade-related APIs.
- **React Web App** — frontend for users to access the platform.
- **PostgreSQL** — relational database for service data.

> **Important:** Confirm the service ports and database names against your local `application.properties` / `application.yml` files before running. The examples below use the ports discussed in the project architecture: Identity `8080`, Course `8081`, React `5173`, PostgreSQL `5432`.

## Architecture

```text
                     React Web Application
                  (Student / Parent / Faculty / Admin)
                               |
                            HTTP/REST
                               |
                   +------------------------+
                   |   API Gateway (later)  |
                   |          :8088         |
                   +------------------------+
                         /            \
                        /              \
             Identity Service       Course Service
                  :8080                  :8081
                    |                      |
             PostgreSQL DB          PostgreSQL DB
              (identity data)       (course data)

Current scope: React + Identity Service + Course Service + PostgreSQL.
The API Gateway is a future integration step unless you have already implemented it.
```

## Technology Stack

- **Frontend:** React, TypeScript/JavaScript, Vite, React Router
- **Backend:** Java, Spring Boot, Spring Web
- **Security:** Spring Security, JWT (if configured in the Identity Service)
- **Database:** PostgreSQL
- **Database tools:** pgAdmin or `psql`
- **Build tools:** Maven / Maven Wrapper
- **Version control:** Git and GitHub

## Repository Layout

A recommended monorepo layout is:

```text
olympiad-learning-academy/
├── README.md
├── .gitignore
├── docker-compose.yml
├── identity-service/
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── pom.xml
│   └── src/
├── course-service/
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── pom.xml
│   └── src/
└── olympiad-identity-ui/
    ├── package.json
    ├── vite.config.*
    └── src/
```

If your folders currently live in separate locations, create a parent folder and copy/move the three projects into it before initializing the monorepo. Preserve each project's `.git` directory only if you intentionally want to keep its existing independent Git history; otherwise, remove nested `.git` directories before creating one repository for the whole project.

## Prerequisites

Install the following:

1. JDK version required by your services (the project was being configured for Java 17).
2. Node.js LTS and npm.
3. PostgreSQL (or Docker Desktop).
4. Git.
5. Optional: pgAdmin and Spring Tools for Eclipse.

Verify installations:

```powershell
java -version
node --version
npm --version
git --version
docker --version
```

## 1. Start PostgreSQL with Docker

From the repository root, create `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16
    container_name: olympiad-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: olympiad_db
      POSTGRES_USER: olympiad_user
      POSTGRES_PASSWORD: change_me_locally
    ports:
      - "5432:5432"
    volumes:
      - olympiad_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U olympiad_user -d olympiad_db"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  olympiad_postgres_data:
```

Start the database:

```powershell
docker compose up -d postgres
docker ps
docker logs olympiad-postgres
```

Connect using pgAdmin or another client:

- Host: `localhost`
- Port: `5432`
- Database: `olympiad_db`
- Username: `olympiad_user`
- Password: the local value you set in `docker-compose.yml`

For stronger separation, use a separate database and database user for each service, for example `identity_db` and `course_db`. Do not commit real passwords to GitHub. For a local-only demo, the Compose password above is a placeholder and should be changed.

## 2. Configure the Identity Service

Open the Identity Service's `src/main/resources/application.properties` or `application.yml`. Adapt the following example to your actual configuration keys:

```properties
server.port=8080

spring.datasource.url=${IDENTITY_DATABASE_URL:jdbc:postgresql://localhost:5432/identity_db}
spring.datasource.username=${IDENTITY_DATABASE_USERNAME:olympiad_user}
spring.datasource.password=${IDENTITY_DATABASE_PASSWORD}
spring.datasource.driver-class-name=org.postgresql.Driver

# Set a strong secret outside source control.
# Use the exact property name expected by your JWT implementation.
app.jwt.secret=${JWT_SECRET}
```

If your service expects `spring.jpa.hibernate.ddl-auto`, Flyway, Liquibase, or a different JWT property name, keep the configuration your code actually uses. Do not add duplicate or incompatible settings blindly.

From the Identity Service directory, run:

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

If the project does not include the Maven Wrapper, use `mvn clean test` and `mvn spring-boot:run` instead.

## 3. Configure the Course Service

Configure the Course Service's `application.properties` / `application.yml`. Example:

```properties
server.port=8081

spring.datasource.url=${COURSE_DATABASE_URL:jdbc:postgresql://localhost:5432/course_db}
spring.datasource.username=${COURSE_DATABASE_USERNAME:olympiad_user}
spring.datasource.password=${COURSE_DATABASE_PASSWORD}
spring.datasource.driver-class-name=org.postgresql.Driver
```

Run it from the Course Service directory:

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

**Database note:** The sample uses `identity_db` and `course_db` to isolate service data. Create these databases first, or change each JDBC URL to the database you actually created. Avoid having both services modify the same tables.

## 4. Configure and Run the React App

Open a terminal in the React project directory:

```powershell
npm install
```

Create a local `.env` file if your Vite app uses an API base URL. Vite environment variables must start with `VITE_`. For example:

```dotenv
VITE_IDENTITY_API_URL=http://localhost:8080
VITE_COURSE_API_URL=http://localhost:8081
```

Use the variable names and URL path conventions expected by your actual frontend code. If your API controllers use `/api/...`, include the appropriate path in the frontend API client or base URL.

Start the frontend:

```powershell
npm run dev
```

Vite commonly serves the application at `http://localhost:5173`.

## 5. Create the PostgreSQL Databases

If you use the single Compose database/user above, connect to PostgreSQL and create service databases:

```sql
CREATE DATABASE identity_db;
CREATE DATABASE course_db;
```

If you want separate database users, create them and grant only the required privileges. Store credentials in local environment variables or an untracked local configuration file. Database schema creation should be handled by the migration tool configured in each service, or by your project's JPA configuration for local development.

## 6. Test the Services

- Open the React URL shown by Vite, typically `http://localhost:5173`.
- Test the Identity Service's actual health or authentication endpoint on `http://localhost:8080`.
- Test the Course Service's actual health or course endpoint on `http://localhost:8081`.
- Check each service's console logs for database connection errors.
- If CORS errors appear, configure each backend to allow the local React origin (`http://localhost:5173`) for development. Do not disable security globally as a workaround.

Endpoint names depend on your controllers; use the routes implemented in your code rather than assuming `/health` or `/api/courses` exists.

## 7. GitHub: Push the Monorepo

### A. Create a `.gitignore`

Create `.gitignore` in the repository root:

```gitignore
# Secrets and environment files
.env
.env.*
!.env.example
**/application-local.properties
**/application-local.yml

# Java / Maven
**/target/
*.class
*.log

# Node / React
**/node_modules/
**/dist/
**/build/
**/.vite/

# IDE and operating-system files
.idea/
.vscode/
.settings/
.project
.classpath
*.iml
.DS_Store
Thumbs.db

# Local database dumps
*.sql
*.dump
*.backup
```

If you intentionally need to version database migration SQL files, place them under your service's migration directory and adjust the broad `*.sql` ignore rule so those migration files are not excluded. Never commit passwords, access tokens, private keys, or production environment files.

### B. Initialize and commit

Run these commands in PowerShell from the **repository root** (the folder containing the root `README.md`):

```powershell
git init
git branch -M main
git status
git add README.md .gitignore docker-compose.yml identity-service course-service olympiad-identity-ui
git status
git commit -m "Add React app and identity and course services"
```

If your folder names differ, replace them with your actual directory names. Review `git status` before committing and ensure `.env`, credentials, generated `target`/`node_modules`, and local database files are not staged.

### C. Create the GitHub repository

1. Sign in to GitHub and create a **new empty repository**, for example `olympiad-learning-academy`.
2. Do not initialize it with a README, `.gitignore`, or license if you already committed those locally.
3. Copy the repository's HTTPS URL, then run (replace the URL with your own):

```powershell
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/olympiad-learning-academy.git
git push -u origin main
```

If `origin` already exists, inspect it with `git remote -v`. Update it only if it points to the wrong repository:

```powershell
git remote set-url origin https://github.com/YOUR_GITHUB_USERNAME/olympiad-learning-academy.git
git push -u origin main
```

For later updates:

```powershell
git add .
git status
git commit -m "Describe your changes"
git push
```

## 8. Important Git Safety Checks

Before pushing:

```powershell
git status
git diff --cached
```

If a secret was committed, deleting it in a later commit is not enough; rotate the credential immediately and remove it from Git history as needed. Keep local `.env` files out of source control and provide safe `.env.example` files with placeholder values only.

## Development Order

1. Start PostgreSQL.
2. Run the Identity Service and verify its database connection.
3. Run the Course Service and verify its database connection.
4. Run the React app and test the UI/API integration.
5. Commit changes and push to GitHub.

## Roadmap

- Add an API Gateway on port `8088`.
- Add centralized configuration and consistent error responses.
- Add automated integration tests.
- Add Dockerfiles and a Compose profile for the services.
- Add CI checks for Maven tests and frontend build.
- Add deployment documentation and production secret management.

---

**Maintainer:** Project team  
**Status:** Development / learning project
