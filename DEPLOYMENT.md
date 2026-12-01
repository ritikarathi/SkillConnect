# Deploying SkillConnect (single server, Docker Compose)

Needs a Linux server with Docker + Docker Compose and ports 80, 8080, 8081, 8082 open.

## 1. Configure
```bash
cp .env.example .env
```
Edit `.env`:
- `PUBLIC_HOST` / `FRONTEND_ORIGIN`: your server IP or domain, e.g. `203.0.113.10` and `http://203.0.113.10`
- `POSTGRES_PASSWORD`: any strong password
- `JWT_SECRET`: `openssl rand -base64 48`
- `ADMIN_PASSWORD_HASH`: BCrypt hash of the admin password:
  ```bash
  docker run --rm httpd:2.4-alpine htpasswd -nbBC 10 "" 'YourAdminPassword' | tr -d ':\n' | sed 's/$2y/$2a/'
  ```
  Put it in `.env` inside single quotes: `ADMIN_PASSWORD_HASH='$2a$10$...'`

## 2. Start
```bash
docker compose up -d --build
docker compose ps          # all services should be Up
docker compose logs -f identity course student
```
First build takes several minutes (Maven downloads dependencies).

## 3. Log in
Open `http://<PUBLIC_HOST>`.
Admin login: **email `admin@skillconnect.local`** + the password you hashed.
The "ADMIN" username shortcut only works in dev mode (`import.meta.env.DEV` in LoginPage.tsx), not in a deployed build.

## 4. Smoke test checklist
1. Register a new student, log in, edit profile
2. Admin: /admin/courses, add a course with status PUBLISHED
3. Student: /courses shows it, search works, enroll, /student/courses lists it
4. Admin: update and delete a course
5. A DRAFT course must NOT appear for students

## Notes
- The Content Service and API Gateway are not deployed (content-service needs S3 storage and is optional).
- DB data lives in the `pgdata` Docker volume. `docker compose down -v` deletes it.
- `deploy/init-db.sh` and the V4 migration only run on first start of a fresh database.
- To go HTTPS later, put a domain + Caddy/Traefik in front and change the URLs in `.env` (https, and the API ports).
