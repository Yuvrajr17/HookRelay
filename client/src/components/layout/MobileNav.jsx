
import { useEffect } from 'react'
import { X, Activity } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { NavigationLinks } from './Sidebar.jsx'

function MobileNav({ isOpen, onNavigate }) {
  const location = useLocation()

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onNavigate()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onNavigate])

  useEffect(() => {
    onNavigate()
  }, [location.pathname])

  if (!isOpen) return null

  return (
    <div className="mobile-nav-layer">
      <button
        type="button"
        className="mobile-nav-backdrop"
        aria-label="Close navigation"
        onClick={onNavigate}
      />

      <aside
        className="mobile-nav-drawer"
        id="mobile-navigation"
        aria-label="Mobile navigation"
      >
        <div className="mobile-nav-header">
          <span className="mobile-nav-title">Navigation</span>

          <button
            type="button"
            className="icon-button"
            aria-label="Close navigation menu"
            onClick={onNavigate}
          >
            <X size={19} />
          </button>
        </div>

        <nav className="mobile-nav-links" aria-label="Primary navigation">
          <NavigationLinks onNavigate={onNavigate} />
        </nav>

        <div className="mobile-nav-footer">
          <Activity size={16} aria-hidden="true" />
          <span>HookRelay Delivery Simulator</span>
        </div>
      </aside>
    </div>
  )
}

export default MobileNav
