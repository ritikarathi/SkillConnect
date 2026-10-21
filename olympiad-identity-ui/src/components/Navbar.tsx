import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { isAdmin } from '../auth/roles'
import { PERMISSION_COURSE_READ } from '../auth/permissions'
import { BrandLogo } from './BrandLogo'
import { ThemeToggle } from './ThemeToggle'

export function Navbar() {
  const { user, roles, hasPermission, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const admin = isAdmin(roles)
  const canReadCourses = hasPermission(PERMISSION_COURSE_READ)

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link className="navbar__brand" to="/dashboard">
          <BrandLogo size={36} />
          <span className="navbar__brand-text">Olympiad Learning Academy</span>
        </Link>

        <button
          type="button"
          className="navbar__toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="sr-only">
            {menuOpen ? 'Close navigation' : 'Open navigation'}
          </span>
          <span className="navbar__toggle-bar" aria-hidden="true" />
          <span className="navbar__toggle-bar" aria-hidden="true" />
          <span className="navbar__toggle-bar" aria-hidden="true" />
        </button>

        <nav
          id="primary-navigation"
          className={`navbar__nav${menuOpen ? ' navbar__nav--open' : ''}`}
          aria-label="Primary"
        >
          <NavLink className="navbar__link" to="/dashboard" onClick={closeMenu}>
            Dashboard
          </NavLink>
          <NavLink className="navbar__link" to="/profile" onClick={closeMenu}>
            Profile
          </NavLink>
          {canReadCourses ? (
            <NavLink className="navbar__link" to="/courses" onClick={closeMenu}>
              Courses
            </NavLink>
          ) : null}
          {admin ? (
            <NavLink
              className="navbar__link"
              to="/admin"
              onClick={closeMenu}
            >
              Administration
            </NavLink>
          ) : null}

          <div className="navbar__account">
            {user ? (
              <span className="navbar__user" title={user.email}>
                {user.firstName} {user.lastName}
              </span>
            ) : null}
            <button
              type="button"
              className="button button--ghost"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>
        </nav>

        <ThemeToggle className="navbar__theme" />
      </div>
    </header>
  )
}
