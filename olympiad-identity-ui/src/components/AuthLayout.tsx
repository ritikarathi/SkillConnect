import type { ReactNode } from 'react'

import { AuthArtwork } from './AuthArtwork'
import { BrandLogo } from './BrandLogo'
import { ThemeToggle } from './ThemeToggle'

interface AuthLayoutProps {
  headline: string
  description: string
  children: ReactNode
}

/**
 * Shared shell of the login and registration pages: a brand panel with the
 * academy artwork and the form card.
 */
export function AuthLayout({
  headline,
  description,
  children,
}: AuthLayoutProps) {
  return (
    <div className="auth-layout">
      <section className="auth-layout__aside" aria-hidden="true">
        <AuthArtwork />
        <div className="auth-layout__aside-content">
          <div className="auth-layout__brand">
            <BrandLogo size={44} />
            <span className="auth-layout__brand-name">
              Olympiad Learning Academy
            </span>
          </div>
          <h1 className="auth-layout__headline">{headline}</h1>
          <p className="auth-layout__text">{description}</p>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-card__topbar">
          <div className="auth-card__brand">
            <BrandLogo size={32} />
            <span className="auth-card__brand-name">
              Olympiad Learning Academy
            </span>
          </div>
          <ThemeToggle />
        </div>

        {children}
      </section>
    </div>
  )
}
