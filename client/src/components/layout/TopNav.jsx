import { Bell, Menu, Moon, Search, Sun, User } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

export default function TopNav({ onOpenSidebar }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="topnav">
      <div className="topnav__left">
        <button
          type="button"
          className="icon-btn topnav__menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="search-box" role="search">
          <Search size={16} className="search-box__icon" aria-hidden="true" />
          <input
            type="search"
            className="search-box__input"
            placeholder="Search developers, projects, or skills (coming soon)..."
            aria-label="Search SkillBridge"
            readOnly
          />
        </div>
      </div>

      <div className="topnav__right">
        <button
          type="button"
          className="icon-btn"
          aria-label="Notifications (no new notifications)"
          title="Notifications (coming soon)"
        >
          <Bell size={18} />
        </button>

        <button
          type="button"
          className="icon-btn theme-toggle-btn"
          onClick={toggleTheme}
          aria-label={
            theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
          }
          title={
            theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
          }
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div className="user-pill">
          <div className="user-pill__avatar" aria-hidden="true">
            <User size={16} />
          </div>
          <div className="user-pill__info">
            <span className="user-pill__name">Student Developer</span>
            <span className="user-pill__role">Workspace Preview</span>
          </div>
        </div>
      </div>
    </header>
  );
}
