
import {
  Activity,
  LayoutDashboard,
  Radio,
  Send,
  TriangleAlert,
} from 'lucide-react'

import { Link, NavLink } from 'react-router-dom'

const navigationItems = [
  {
    to: '/',
    label: 'Overview',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/destinations',
    label: 'Destinations',
    icon: Radio,
  },
  {
    to: '/events',
    label: 'Events',
    icon: Send,
  },
  {
    to: '/dlq',
    label: 'Dead letter queue',
    icon: TriangleAlert,
  },
]

function NavigationLinks({ onNavigate }) {
  return navigationItems.map(({ to, label, icon: Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `nav-link${isActive ? ' nav-link--active' : ''}`
      }
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  ))
}

function Sidebar() {
  return (
    <aside className="sidebar">
      <Link
        className="brand"
        to="/"
        aria-label="HookRelay home"
      >
        <span className="brand-mark">H</span>
        <span>HookRelay</span>
      </Link>

      <nav
        className="sidebar-nav"
        aria-label="Primary navigation"
      >
        <NavigationLinks />
      </nav>

      <div className="sidebar-footer">
        <Activity size={16} aria-hidden="true" />
        <span>Delivery simulator</span>
      </div>
    </aside>
  )
}

export { NavigationLinks }
export default Sidebar
