import { Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from '../components/AppLayout'
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RequirePermission,
  RequireRole,
} from '../auth/ProtectedRoute'
import { ROLE_ADMIN } from '../auth/roles'
import {
  PERMISSION_COURSE_CREATE,
  PERMISSION_COURSE_READ,
  PERMISSION_COURSE_UPDATE,
} from '../auth/permissions'
import { AdminPage } from '../pages/AdminPage'
import { CourseDetailPage } from '../pages/CourseDetailPage'
import { CourseFormPage } from '../pages/CourseFormPage'
import { CoursesPage } from '../pages/CoursesPage'
import { DashboardPage } from '../pages/DashboardPage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProfilePage } from '../pages/ProfilePage'
import { RegisterPage } from '../pages/RegisterPage'
import { UnauthorizedPage } from '../pages/UnauthorizedPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />

        <Route
          path="/courses"
          element={
            <RequirePermission permission={PERMISSION_COURSE_READ}>
              <CoursesPage />
            </RequirePermission>
          }
        />
        <Route
          path="/courses/new"
          element={
            <RequirePermission permission={PERMISSION_COURSE_CREATE}>
              <CourseFormPage mode="create" />
            </RequirePermission>
          }
        />
        <Route
          path="/courses/:id"
          element={
            <RequirePermission permission={PERMISSION_COURSE_READ}>
              <CourseDetailPage />
            </RequirePermission>
          }
        />
        <Route
          path="/courses/:id/edit"
          element={
            <RequirePermission permission={PERMISSION_COURSE_UPDATE}>
              <CourseFormPage mode="edit" />
            </RequirePermission>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireRole role={ROLE_ADMIN}>
              <AdminPage />
            </RequireRole>
          }
        />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
