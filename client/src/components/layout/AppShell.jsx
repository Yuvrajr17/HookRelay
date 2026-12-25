
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import MobileNav from './MobileNav.jsx'
import Sidebar from './Sidebar.jsx'

function AppShell() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)

  return (
    <div className="app-shell">
      <Sidebar />

      <header className="mobile-header">
        <Link className="brand" to="/" aria-label="HookRelay home">
          <span className="brand-mark">H</span>
          <span>HookRelay</span>
        </Link>

        <button
          className="icon-button"
          type="button"
          aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileNavOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsMobileNavOpen((isOpen) => !isOpen)}
        >
          {isMobileNavOpen
            ? <X aria-hidden="true" />
            : <Menu aria-hidden="true" />}
        </button>
      </header>

      <MobileNav
        isOpen={isMobileNavOpen}
        onNavigate={() => setIsMobileNavOpen(false)}
      />

      <main className="app-content">
        <Outlet />
      </main>
    </div>
  )
}

export default AppShell
