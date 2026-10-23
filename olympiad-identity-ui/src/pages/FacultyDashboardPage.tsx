import { Link } from 'react-router-dom'

import { Alert } from '../components/Alert'
import { EmptyState } from '../components/EmptyState'
import { useAuth } from '../auth/useAuth'
import { splitAuthorities } from '../auth/permissions'

/**
 * The dashboard of the teaching staff.
 *
 * The Identity Service knows the `TEACHER` role, but no backend endpoint
 * exposes teaching specific data: there is no class, no assignment and no
 * grading endpoint in the Course Service or the Student Service. The page
 * therefore reports what the account really owns and marks the rest as not
 * available instead of inventing data.
 */
export function FacultyDashboardPage() {
  const { user, roles, authorities, authoritiesError } = useAuth()

  const { roles: authorityRoles, permissions } = splitAuthorities(authorities)

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : 'Teacher'

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">Faculty dashboard</p>
          <h1 className="page__title">Welcome back, {displayName}</h1>
        </div>
        <div className="card__actions">
          <Link className="button button--secondary" to="/courses">
            Course Catalogue
          </Link>
        </div>
      </header>

      <section className="card" aria-labelledby="faculty-account-heading">
        <h2 className="card__title" id="faculty-account-heading">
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
            <dt>Roles</dt>
            <dd>{roles.length > 0 ? roles.join(', ') : '—'}</dd>
          </div>
          <div className="detail-list__row">
            <dt>Permissions</dt>
            <dd>
              {permissions.length > 0 ? permissions.join(', ') : 'none mapped'}
            </dd>
          </div>
        </dl>
        {authoritiesError ? (
          <Alert variant="warning" title="Authorities unavailable">
            {authoritiesError}
          </Alert>
        ) : null}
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
      </section>

      <section className="card" aria-labelledby="faculty-features-heading">
        <h2 className="card__title" id="faculty-features-heading">
          Teaching features
        </h2>
        <EmptyState
          title="Not available yet"
          description={
            <>
              <p>
                The backend does not offer any teaching specific endpoint yet.
                There is no class, roster, assignment or grading API in the
                Course Service or the Student Service, so this dashboard cannot
                show real teaching data.
              </p>
              <p>
                What the backend does support is the course catalogue and -
                depending on the permissions that are mapped to your role - the
                course management of the Course Service.
              </p>
            </>
          }
          action={
            <Link className="button button--primary" to="/courses">
              Open the course catalogue
            </Link>
          }
        />
      </section>
    </div>
  )
}
