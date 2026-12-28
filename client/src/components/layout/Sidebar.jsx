import {
  Compass,
  FolderKanban,
  Handshake,
  LayoutDashboard,
  Settings,
  Sparkles,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Discover Developers', to: '/discover', icon: Compass },
  { label: 'Projects', to: '/projects', icon: FolderKanban },
  { label: 'My Teams', to: '/teams', icon: Users },
  { label: 'Collaborations', to: '/collaborations', icon: Handshake },
  { label: 'Profile', to: '/profile', icon: UserCircle },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__header">
          <div className="brand">
            <div className="brand__logo" aria-hidden="true">
              <Sparkles size={20} />
            </div>
            <div className="brand__text">
              <span className="brand__name">SkillBridge</span>
              <span className="brand__tagline">Connect. Collaborate. Create.</span>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn sidebar__close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          <p className="sidebar__section-label">Workspace</p>
          <ul className="sidebar__list">
            {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                  }
                >
                  <Icon size={18} className="sidebar__link-icon" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__badge-card">
            <span className="badge badge--indigo">Week 1 • Day 1</span>
            <p className="sidebar__footer-text">
              Foundation setup &amp; API health monitoring active.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
