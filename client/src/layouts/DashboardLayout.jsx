import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";
import GungunChat from "../components/GungunChat.jsx";
import { Icon } from "../components/Icon.jsx";
import { getMe } from "../api/auth.js";
import "./DashboardLayout.css";

const MOBILE_NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: "dashboard" },
  { to: "/resume-feedback", label: "ATS Resume", icon: "feedback" },
  { to: "/interview-questions", label: "Interview", icon: "interview" },
  { to: "/jobs", label: "Jobs", icon: "jobs" },
  { to: "/profile", label: "Profile", icon: "profile" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

export default function DashboardLayout({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    setToken(savedToken);

    if (!savedToken) {
      navigate("/login");
      return;
    }

    getMe(savedToken)
      .then((data) => {
        setUser(data);
        setLoading(false);
        if (data?.settings) {
          const { fontSize, reducedMotion } = data.settings;
          document.documentElement.style.fontSize =
            fontSize === "compact" ? "14px" : fontSize === "large" ? "18px" : "16px";
          document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
        }
      })
      .catch(() => {
        localStorage.removeItem("token");
        setToken(null);
        navigate("/login");
      });
  }, [navigate]);

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="dashboard-layout__main">
        <Topbar user={user} />
        <main className="dashboard-layout__content">
          {typeof children === "function" ? children(user, { loading }) : children}
        </main>

        {/* Mobile Navigation Bar */}
        <nav className="mobile-bottom-nav">
          {MOBILE_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `mobile-bottom-nav__item ${isActive ? "mobile-bottom-nav__item--active" : ""}`}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <GungunChat token={token} />
    </div>
  );
}
