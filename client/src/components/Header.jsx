import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext.jsx";
import "./Header.css";

export default function Header() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const { isDark, toggleTheme } = useTheme();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <header className="figma-header">
      {/* BRAND LOGO */}
      <Link to="/" className="figma-header__brand">
        <div className="figma-header__icon-box">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
          </svg>
        </div>
        <div className="figma-header__brand-text">
          <span className="figma-header__title">Placement Cell</span>
          <span className="figma-header__subtitle">AI PLACEMENT ASSISTANT</span>
        </div>
      </Link>

      {/* CENTER NAV LINKS */}
      <nav className="figma-header__center-nav">
        <a href="#features" className="figma-header__nav-link">Features</a>
        <Link to={token ? "/dashboard" : "/login"} className="figma-header__nav-link">Dashboard</Link>
        <Link to="/interview-questions" className="figma-header__nav-link">Practice Lab</Link>
        <Link to="/jobs" className="figma-header__nav-link">Jobs & Openings</Link>
      </nav>

      {/* RIGHT ACTIONS */}
      <div className="figma-header__actions">
        {/* THEME TOGGLE */}
        <button
          type="button"
          onClick={toggleTheme}
          className="theme-toggle-btn"
          aria-label={isDark ? "Switch to Cozy Lavender Light Mode" : "Switch to Futuristic AI Dark Mode"}
          title={isDark ? "Switch to Cozy Lavender (Light Mode)" : "Switch to Futuristic AI (Dark Mode)"}
        >
          {isDark ? (
            /* Sun Icon for dark mode */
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
            /* Moon Icon for light mode */
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        {token ? (
          <>
            <Link to="/dashboard" className="figma-header__login-link">
              Dashboard
            </Link>
            <button type="button" className="btn-pill-teal" onClick={handleLogout}>
              Log Out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="figma-header__login-link">
              Log In
            </Link>
            <Link to="/signup" className="btn-pill-teal">
              Get Started →
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
