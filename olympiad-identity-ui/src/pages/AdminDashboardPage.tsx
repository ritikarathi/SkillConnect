import { useCallback } from 'react'
import { Link } from 'react-router-dom'

import { Alert } from '../components/Alert'
import { StatCard } from '../components/StatCard'
import { useAuth } from '../auth/useAuth'
import { adminApi } from '../api/adminApi'
import { catalogApi } from '../api/catalogApi'
import { useAsyncResource } from '../hooks/useAsyncResource'
import type { AdminUserResponse } from '../types/auth'
import type { CatalogPage } from '../types/course'

/**
 * The dashboard of an administrator.
 *
 * Every number is read from the backend. When the account does not own the
 * permission that an endpoint requires, the backend answers 403 and the page
 * reports "not available" for that tile instead of inventing a value.
 */
export function AdminDashboardPage() {
  const { user, roles, hasPermission } = useAuth()

  const usersLoader = useCallback(() => adminApi.listUsers(), [])
  const catalogLoader = useCallback(
    () => catalogApi.list({ page: 0, size: 1 }),
    [],
  )

  const usersResource = useAsyncResource<AdminUserResponse[]>(
    usersLoader,
    'users',
    'The number of users could not be loaded.',
  )
  const catalogResource = useAsyncResource<CatalogPage>(
    catalogLoader,
    'catalogue',
    'The number of courses could not be loaded.',
  )

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : 'Administrator'

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Admin dashboard</p>
          <h1 className="page__title">Welcome back, {displayName}</h1>
        </div>
        <div className="card__actions">
          <Link className="button button--secondary" to="/admin">
            Administration
          </Link>
          <Link className="button button--primary" to="/admin/courses">
            Admin Panel
          </Link>
        </div>
      </header>

      <section className="stat-grid" aria-label="Platform overview">
        <StatCard
          label="Users"
          value={
            usersResource.loading
              ? '—'
              : (usersResource.data?.length ?? '—')
          }
          hint="Registered accounts"
        />
        <StatCard
          label="Published courses"
          value={
            catalogResource.loading
              ? '—'
              : (catalogResource.data?.totalElements ?? '—')
          }
          hint="Courses currently open for enrollment"
        />
        <StatCard
          label="Your roles"
          value={roles.length > 0 ? roles.join(', ') : '—'}
          hint="Roles of your account"
        />
      </section>

      {usersResource.error ? (
        <Alert variant="warning" title="Not available">
          The number of users is not available for your account.
        </Alert>
      ) : null}

      {catalogResource.error ? (
        <Alert variant="warning" title="Not available">
          {catalogResource.error}
        </Alert>
      ) : null}

      <div className="card-grid">
        <section className="card" aria-labelledby="admin-management-heading">
          <h2 className="card__title" id="admin-management-heading">
            Management
          </h2>
          <ul className="link-list">
            <li>
              <Link className="link" to="/admin">
                Users, roles and permissions
              </Link>
              <span className="link-list__description">
                Manage user accounts, roles and permissions.
              </span>
            </li>
            <li>
              <Link className="link" to="/admin/courses">
                Course management
              </Link>
              <span className="link-list__description">
                Add, update and view training courses for students.
              </span>
            </li>
            <li>
              <Link className="link" to="/courses">
                Course catalogue
              </Link>
              <span className="link-list__description">
                The published courses a student can enrol in.
              </span>
            </li>
          </ul>
        </section>

        <section className="card" aria-labelledby="admin-session-heading">
          <h2 className="card__title" id="admin-session-heading">
            Session
          </h2>
          <p className="card__text">
            You stay signed in on this browser tab until your session expires. Sign in again if you are asked to.
          </p>
          <p className="card__hint">
            Permissions of your account are listed on the{' '}
            <Link className="link" to="/profile">
              account page
            </Link>
            .
          </p>
          {hasPermission('PERMISSION_MANAGE') ? null : (
            <p className="card__hint">
              The seed migrations do not map any permission to a role. Until an
              administrator maps them through the RBAC API, the admin endpoints
              answer with 403.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
