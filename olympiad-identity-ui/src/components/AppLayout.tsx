import { Outlet } from 'react-router-dom'

import { Navbar } from './Navbar'

export function AppLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        <p>Olympiad Learning Academy &middot; Identity Service frontend</p>
      </footer>
    </div>
  )
}
