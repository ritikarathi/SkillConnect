import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Alert } from '../components/Alert'
import { useAuth } from '../auth/useAuth'
import { isAdmin, normalizeRole } from '../auth/roles'
import {
  PERMISSION_COURSE_READ,
  splitAuthorities,
} from '../auth/permissions'
import { rbacApi } from '../api/rbacApi'
import { ApiError } from '../api/errors'

interface ProbeState {
  key: string
  status: 'idle' | 'pending' | 'granted' | 'denied' | 'error'
  message?: string
}

const ROLE_DESCRIPTIONS: Record<string, string> = {
  ADMIN:
    'Administrator. Management endpoints additionally require backend permissions such as USER_READ, USER_CREATE, USER_UPDATE, USER_DELETE, ROLE_ASSIGN or PERMISSION_MANAGE.',
  TEACHER:
    'Teaching staff. The Identity Service decides which resources a teacher role may reach through the permissions assigned to the role.',
  STUDENT:
    'Learner. The Identity Service decides which resources a student role may reach through the permissions assigned to the role.',
  COURSE_MANAGER:
    'Course manager. May read, create and update courses of the Course Service.',
}

const PERMISSION_DESCRIPTIONS: Record<string, string> = {
  COURSE_READ: 'May read the course list and the course details.',
  COURSE_CREATE: 'May create new courses.',
  COURSE_UPDATE: 'May change existing courses.',
  COURSE_DELETE: 'May delete courses.',
}

function describePermission(permission: string): string {
  return (
    PERMISSION_DESCRIPTIONS[permission] ??
    'Permission assigned by the Identity Service.'
  )
}

export function DashboardPage() {
  const { user, roles, authorities, authoritiesError, hasPermission } =
    useAuth()
  const [probes, setProbes] = useState<Record<string, ProbeState>>({})

  const { roles: authorityRoles, permissions } = splitAuthorities(authorities)
  const canReadCourses = hasPermission(PERMISSION_COURSE_READ)

  const runProbe = async (
    key: string,
    probe: () => Promise<{ message: string }>,
  ) => {
    setProbes((current) => ({
      ...current,
      [key]: { key, status: 'pending' },
    }))
    try {
      const result = await probe()
      setProbes((current) => ({
        ...current,
        [key]: { key, status: 'granted', message: result.message },
      }))
    } catch (error) {
      if (error instanceof ApiError && error.isForbidden) {
        setProbes((current) => ({
          ...current,
          [key]: {
            key,
            status: 'denied',
            message: error.message,
          },
        }))
        return
      }
      setProbes((current) => ({
        ...current,
        [key]: {
          key,
          status: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'The access check could not be completed.',
        },
      }))
    }
  }

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : 'Signed-in user'

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Dashboard</p>
          <h1 className="page__title">Welcome back, {displayName}</h1>
        </div>
        <div className="card__actions">
          {canReadCourses ? (
            <Link className="button button--secondary" to="/courses">
              Open courses
            </Link>
          ) : null}
          {isAdmin(roles) ? (
            <Link className="button button--secondary" to="/admin">
              Open administration
            </Link>
          ) : null}
        </div>
      </header>

      <div className="card-grid">
        <section className="card" aria-labelledby="account-heading">
          <h2 className="card__title" id="account-heading">
            Your account
          </h2>
          <dl className="detail-list">
            <div className="detail-list__row">
              <dt>Name</dt>
              <dd>{user ? `${user.firstName} ${user.lastName}` : '—'}</dd>
            </div>
            <div className="detail-list__row">
              <dt>Email</dt>
              <dd>{user?.email ?? '—'}</dd>
            </div>
            <div className="detail-list__row">
              <dt>User ID</dt>
              <dd className="detail-list__mono">{user?.id ?? '—'}</dd>
            </div>
            <div className="detail-list__row">
              <dt>Status</dt>
              <dd>
                Managed by the Identity Service. The current-user endpoint does
                not expose the account status.
              </dd>
            </div>
          </dl>
        </section>

        <section className="card" aria-labelledby="roles-heading">
          <h2 className="card__title" id="roles-heading">
            Roles
          </h2>
          {roles.length === 0 ? (
            <p className="card__text">
              The Identity Service did not assign a role to this account.
            </p>
          ) : (
            <ul className="role-list">
              {roles.map((role) => (
                <li className="role-list__item" key={role}>
                  <span className="badge">{normalizeRole(role)}</span>
                  <p className="role-list__description">
                    {ROLE_DESCRIPTIONS[normalizeRole(role)] ??
                      'Role assigned by the Identity Service.'}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="card__hint">
            Roles come from <code>GET /api/auth/me</code>. The permissions that
            are mapped to those roles are listed below and are read from{' '}
            <code>GET /api/auth/permissions</code>.
          </p>
        </section>

        <section className="card" aria-labelledby="authorities-heading">
          <h2 className="card__title" id="authorities-heading">
            Authorities
          </h2>
          {authoritiesError ? (
            <Alert variant="warning" title="Authorities unavailable">
              {authoritiesError}
            </Alert>
          ) : null}
          {permissions.length === 0 ? (
            <p className="card__text">
              The Identity Service did not assign a permission to this account.
            </p>
          ) : (
            <ul className="tag-list">
              {permissions.map((permission) => (
                <li key={permission}>
                  <span className="badge">{permission}</span>
                  <span className="tag-list__description">
                    {describePermission(permission)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {authorityRoles.length > 0 ? (
            <p className="card__hint">
              Roles reported as authorities:{' '}
              {authorityRoles.map((role) => (
                <span className="badge" key={role}>
                  ROLE_{role}
                </span>
              ))}
            </p>
          ) : null}
          <p className="card__hint">
            The authorities decide which actions the interface offers. The
            backend checks them again for every protected request, so a hidden
            button is never the only protection.
          </p>
        </section>
      </div>

      <section className="card" aria-labelledby="access-heading">
        <h2 className="card__title" id="access-heading">
          Backend access check
        </h2>
        <p className="card__text">
          The Identity Service enforces every action with its own permission
          model. These checks call the real diagnostic endpoints so you can see
          which authorities your account currently owns.
        </p>

        <div className="probe-list">
          <div className="probe">
            <div className="probe__header">
              <code>GET /api/rbac-test/users</code>
              <button
                type="button"
                className="button button--secondary button--small"
                disabled={probes.userRead?.status === 'pending'}
                onClick={() => runProbe('userRead', rbacApi.probeUserRead)}
              >
                {probes.userRead?.status === 'pending' ? 'Checking…' : 'Check'}
              </button>
            </div>
            {probes.userRead ? (
              <ProbeResult probe={probes.userRead} />
            ) : null}
          </div>

          <div className="probe">
            <div className="probe__header">
              <code>GET /api/rbac-test/permission-management</code>
              <button
                type="button"
                className="button button--secondary button--small"
                disabled={
                  probes.permissionManagement?.status === 'pending'
                }
                onClick={() =>
                  runProbe(
                    'permissionManagement',
                    rbacApi.probePermissionManagement,
                  )
                }
              >
                {probes.permissionManagement?.status === 'pending'
                  ? 'Checking…'
                  : 'Check'}
              </button>
            </div>
            {probes.permissionManagement ? (
              <ProbeResult probe={probes.permissionManagement} />
            ) : null}
          </div>
        </div>
      </section>

      <section className="card card--muted" aria-labelledby="session-heading">
        <h2 className="card__title" id="session-heading">
          Session
        </h2>
        <p className="card__text">
          The Identity Service issues a stateless bearer token that is kept in
          this browser tab. There is no refresh or revocation endpoint, so the
          token stays valid until it expires.
        </p>
        <p className="card__hint">
          <Link className="link" to="/profile">
            View your profile
          </Link>
        </p>
      </section>
    </div>
  )
}

function ProbeResult({ probe }: { probe: ProbeState }) {
  if (probe.status === 'pending') {
    return (
      <p className="probe__result probe__result--pending" role="status">
        Checking access…
      </p>
    )
  }

  if (probe.status === 'granted') {
    return (
      <Alert variant="success" title="Access granted">
        {probe.message}
      </Alert>
    )
  }

  if (probe.status === 'denied') {
    return (
      <Alert variant="error" title="Access denied">
        {probe.message} Your session stays active; the Identity Service
        simply denied this operation.
      </Alert>
    )
  }

  return (
    <Alert variant="warning" title="Check failed">
      {probe.message}
    </Alert>
  )
}
