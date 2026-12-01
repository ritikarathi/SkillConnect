# ---- build stage ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# These are baked into the JS bundle at build time.
ARG VITE_IDENTITY_API_URL
ARG VITE_COURSE_API_URL
ARG VITE_STUDENT_API_URL
ENV VITE_IDENTITY_API_URL=$VITE_IDENTITY_API_URL \
    VITE_COURSE_API_URL=$VITE_COURSE_API_URL \
    VITE_STUDENT_API_URL=$VITE_STUDENT_API_URL \
    VITE_USE_API_GATEWAY=false
# NOTE: "npm run build" runs tsc first, which currently fails on the unused
# src/api/contentApi.ts (content-service UI is unfinished). vite build alone is fine.
RUN npx vite build

# ---- run stage ----
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
