import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./Icon.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import "./Topbar.css";

export default function Topbar({ user }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "?";

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <header className="topbar">
      <div className="topbar__left">
        <span className="topbar__tagline">Placement Cell Command Center</span>
      </div>

      <div className="topbar__right">
        {/* THEME TOGGLE BUTTON */}
        <button
          type="button"
          onClick={toggleTheme}
          className="theme-toggle-btn topbar__theme-btn"
          aria-label={isDark ? "Switch to Cozy Lavender Light Mode" : "Switch to Futuristic AI Dark Mode"}
          title={isDark ? "Switch to Cozy Lavender (Light Mode)" : "Switch to Futuristic AI (Dark Mode)"}
        >
          {isDark ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        <button className="topbar__bell" aria-label="Notifications" title="Placement Notifications">
          <Icon name="bell" size={19} />
          <span className="topbar__bell-dot" />
        </button>

        <div className="topbar__user">
          <button className="topbar__user-btn" onClick={() => setMenuOpen((o) => !o)}>
            <span className="topbar__avatar">{initial}</span>
            <div className="topbar__user-meta">
              <span className="topbar__name">{user?.name || "Candidate"}</span>
              <span className="topbar__subrole">{user?.targetRole || "Software Engineer"}</span>
            </div>
            <Icon name="chevron-down" size={15} />
          </button>

          {menuOpen && (
            <div className="topbar__menu">
              <div className="topbar__menu-header">
                <strong>{user?.name || "Student Candidate"}</strong>
                <span>{user?.email || "Signed In"}</span>
              </div>
              <button onClick={() => { setMenuOpen(false); navigate("/profile"); }}>
                <span>👤</span> Placement Profile
              </button>
              <button onClick={() => { setMenuOpen(false); navigate("/settings"); }}>
                <span>⚙️</span> System Settings
              </button>
              <button onClick={handleLogout} className="topbar__menu-danger">
                <span>🚪</span> Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
