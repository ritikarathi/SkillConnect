import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from '../components/AppLayout'
import { LoadingScreen } from '../components/LoadingScreen'
import { LoginPage } from '../pages/LoginPage'
import { RegisterPage } from '../pages/RegisterPage'
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RequirePermission,
  RequireRole,
} from '../auth/ProtectedRoute'
import { ROLE_ADMIN, ROLE_STUDENT, ROLE_TEACHER } from '../auth/roles'
import {
  PERMISSION_COURSE_CREATE,
  PERMISSION_COURSE_READ,
  PERMISSION_COURSE_UPDATE,
} from '../auth/permissions'

/**
 * The pages of the protected area are loaded on demand, so the first paint
 * only carries the code the authentication pages really need. The login and
 * the registration page stay in the initial chunk because they are the entry
 * point of the application.
 */
const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
)
const StudentDashboardPage = lazy(() =>
  import('../pages/StudentDashboardPage').then((module) => ({
    default: module.StudentDashboardPage,
  })),
)
const FacultyDashboardPage = lazy(() =>
  import('../pages/FacultyDashboardPage').then((module) => ({
    default: module.FacultyDashboardPage,
  })),
)
const AdminDashboardPage = lazy(() =>
  import('../pages/AdminDashboardPage').then((module) => ({
    default: module.AdminDashboardPage,
  })),
)
const ParentDashboardPage = lazy(() =>
  import('../pages/ParentDashboardPage').then((module) => ({
    default: module.ParentDashboardPage,
  })),
)
const StudentProfilePage = lazy(() =>
  import('../pages/StudentProfilePage').then((module) => ({
    default: module.StudentProfilePage,
  })),
)
const MyCoursesPage = lazy(() =>
  import('../pages/MyCoursesPage').then((module) => ({
    default: module.MyCoursesPage,
  })),
)
const CourseCataloguePage = lazy(() =>
  import('../pages/CourseCataloguePage').then((module) => ({
    default: module.CourseCataloguePage,
  })),
)
const CourseCatalogueDetailPage = lazy(() =>
  import('../pages/CourseCatalogueDetailPage').then((module) => ({
    default: module.CourseCatalogueDetailPage,
  })),
)
const CourseManagementPage = lazy(() =>
  import('../pages/CourseManagementPage').then((module) => ({
    default: module.CourseManagementPage,
  })),
)
const CourseManagementDetailPage = lazy(() =>
  import('../pages/CourseManagementDetailPage').then((module) => ({
    default: module.CourseManagementDetailPage,
  })),
)
const CourseFormPage = lazy(() =>
  import('../pages/CourseFormPage').then((module) => ({
    default: module.CourseFormPage,
  })),
)
const AdminPage = lazy(() =>
  import('../pages/AdminPage').then((module) => ({ default: module.AdminPage })),
)
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((module) => ({
    default: module.ProfilePage,
  })),
)
const UnauthorizedPage = lazy(() =>
  import('../pages/UnauthorizedPage').then((module) => ({
    default: module.UnauthorizedPage,
  })),
)
const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((module) => ({
    default: module.NotFoundPage,
  })),
)

/**
 * The routes of the academy.
 *
 * The guards are a usability feature: they keep the interface consistent with
 * the identity the Identity Service reported. The backend remains the component
 * that enforces authorization for every protected request.
 */
export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen label="Loading the page" />}>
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

          <Route
            path="/student/dashboard"
            element={
              <RequireRole role={ROLE_STUDENT}>
                <StudentDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/student/profile"
            element={
              <RequireRole role={ROLE_STUDENT}>
                <StudentProfilePage />
              </RequireRole>
            }
          />
          <Route
            path="/student/courses"
            element={
              <RequireRole role={ROLE_STUDENT}>
                <MyCoursesPage />
              </RequireRole>
            }
          />

          <Route
            path="/faculty/dashboard"
            element={
              <RequireRole role={ROLE_TEACHER}>
                <FacultyDashboardPage />
              </RequireRole>
            }
          />
          <Route path="/parent/dashboard" element={<ParentDashboardPage />} />

          <Route
            path="/admin/dashboard"
            element={
              <RequireRole role={ROLE_ADMIN}>
                <AdminDashboardPage />
              </RequireRole>
            }
          />

          <Route path="/courses" element={<CourseCataloguePage />} />
          <Route path="/courses/:id" element={<CourseCatalogueDetailPage />} />

          <Route path="/profile" element={<ProfilePage />} />

          <Route
            path="/admin"
            element={
              <RequireRole role={ROLE_ADMIN}>
                <AdminPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/courses"
            element={
              <RequirePermission permission={PERMISSION_COURSE_READ}>
                <CourseManagementPage />
              </RequirePermission>
            }
          />
          <Route
            path="/admin/courses/new"
            element={
              <RequirePermission permission={PERMISSION_COURSE_CREATE}>
                <CourseFormPage mode="create" />
              </RequirePermission>
            }
          />
          <Route
            path="/admin/courses/:id"
            element={
              <RequirePermission permission={PERMISSION_COURSE_READ}>
                <CourseManagementDetailPage />
              </RequirePermission>
            }
          />
          <Route
            path="/admin/courses/:id/edit"
            element={
              <RequirePermission permission={PERMISSION_COURSE_UPDATE}>
                <CourseFormPage mode="edit" />
              </RequirePermission>
            }
          />
        </Route>

        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
