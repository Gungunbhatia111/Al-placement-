import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { changePassword, getMe, updateMe } from "../api/auth.js";
import "./Settings.css";

const STORAGE_KEY = "placementSettings";

const defaultSettings = {
  fontSize: "normal",
  reducedMotion: false,
  newJobs: true,
  interviewReminders: true,
  resumeTips: true,
  weeklyDigest: false,
  profileVisible: true,
  showLocation: true,
  showPackagePreference: false,
  shareDataUsage: true,
};

function readSettings() {
  try {
    return { ...defaultSettings, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return defaultSettings;
  }
}

function IOSToggle({ label, desc, checked, onChange }) {
  return (
    <div className="cmd-setting-row">
      <div className="cmd-setting-info">
        <strong className="cmd-setting-label">{label}</strong>
        {desc && <p className="cmd-setting-desc">{desc}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`cmd-ios-switch ${checked ? "cmd-ios-switch--active" : ""}`}
        onClick={onChange}
      >
        <span className="cmd-ios-thumb" />
      </button>
    </div>
  );
}

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState(readSettings);
  const [toastMessage, setToastMessage] = useState("");

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const token = localStorage.getItem("token");

  useEffect(() => {
    document.documentElement.style.fontSize =
      settings.fontSize === "compact" ? "14px" : settings.fontSize === "large" ? "18px" : "16px";
    document.documentElement.dataset.reducedMotion = settings.reducedMotion ? "true" : "false";
  }, [settings.fontSize, settings.reducedMotion]);

  useEffect(() => {
    if (!token) return;
    getMe(token)
      .then((user) => {
        if (user?.settings) {
          const merged = { ...defaultSettings, ...user.settings };
          setSettings(merged);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        }
      })
      .catch(() => {});
  }, [token]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2800);
  };

  const updateField = (field, value) => {
    setSettings((prev) => {
      const next = { ...prev, [field]: value };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (token) {
        updateMe(token, { settings: next }).catch(() => {});
      }
      return next;
    });
    showToast("Preferences Updated Successfully");
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    showToast(`Theme switched to ${newTheme === "dark" ? "Futuristic AI (Dark)" : newTheme === "light" ? "Cozy Lavender (Light)" : "System Default"}`);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 6) {
      setPasswordStatus({ type: "error", message: "New password must be at least 6 characters long." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: "error", message: "New passwords do not match." });
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword(token, { currentPassword, newPassword });
      setPasswordStatus({ type: "success", message: "Password updated successfully!" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordStatus({ type: "error", message: err.message || "Failed to update password." });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleResetData = () => {
    if (window.confirm("Reset all candidate local preferences to defaults?")) {
      localStorage.removeItem(STORAGE_KEY);
      setSettings(defaultSettings);
      if (token) {
        updateMe(token, { settings: defaultSettings }).catch(() => {});
      }
      handleThemeChange("system");
      showToast("Settings Reset to Defaults");
    }
  };

  const handleExportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(settings, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "placement_candidate_settings.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast("Candidate Data Exported");
  };

  return (
    <DashboardLayout>
      <div className="cmd-settings-page">
        {/* HEADER */}
        <div className="cmd-settings-header">
          <div>
            <span className="command-profile-eyebrow">Account Preferences</span>
            <h1 className="command-profile-title">System Settings & Customization</h1>
            <p className="command-profile-sub">
              Manage appearance, visual theme, notification alerts, security credentials, and data privacy.
            </p>
          </div>
        </div>

        {/* TOAST NOTIFICATION */}
        {toastMessage && (
          <div className="cmd-toast-banner">
            <span>✓ {toastMessage}</span>
          </div>
        )}

        {/* 1. APPEARANCE & THEME CARD */}
        <section className="command-card cmd-settings-card">
          <div className="cmd-card-title-row">
            <span className="cmd-section-icon">🎨</span>
            <div>
              <h3>Visual Theme & Palette</h3>
              <p className="cmd-card-sub">Choose between the Cozy Lavender light experience or the Futuristic AI dark mode.</p>
            </div>
          </div>

          <div className="cmd-theme-grid">
            <button
              type="button"
              className={`cmd-theme-option ${theme === "light" ? "cmd-theme-option--active" : ""}`}
              onClick={() => handleThemeChange("light")}
            >
              <span className="cmd-theme-icon">🌸</span>
              <strong>Cozy Lavender</strong>
              <span className="cmd-theme-desc">Light Mode • Lavender Surfaces (#EEE7FF) & Warm Violet (#8B72D9)</span>
            </button>

            <button
              type="button"
              className={`cmd-theme-option ${theme === "dark" ? "cmd-theme-option--active" : ""}`}
              onClick={() => handleThemeChange("dark")}
            >
              <span className="cmd-theme-icon">🌌</span>
              <strong>Futuristic AI</strong>
              <span className="cmd-theme-desc">Dark Mode • Deep Navy (#0B1026) & Neon Blue (#00D4FF)</span>
            </button>

            <button
              type="button"
              className={`cmd-theme-option ${theme === "system" ? "cmd-theme-option--active" : ""}`}
              onClick={() => handleThemeChange("system")}
            >
              <span className="cmd-theme-icon">💻</span>
              <strong>System Automatic</strong>
              <span className="cmd-theme-desc">Automatically synchronizes with your device display settings</span>
            </button>
          </div>
        </section>

        {/* 2. SECURITY & PASSWORD MANAGEMENT */}
        <section className="command-card cmd-settings-card">
          <div className="cmd-card-title-row">
            <span className="cmd-section-icon">🔒</span>
            <div>
              <h3>Account Security & Password</h3>
              <p className="cmd-card-sub">Change your candidate password with verified encryption.</p>
            </div>
          </div>

          {passwordStatus && (
            <div className={`auth-notice-banner ${passwordStatus.type === "error" ? "auth-notice-banner--error" : "auth-notice-banner--info"}`}>
              <span>{passwordStatus.message}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="cmd-settings-password-form">
            <div className="command-field-group">
              <label className="cmd-input-label">Current Password</label>
              <input
                type="password"
                className="command-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <div className="command-grid-2col">
              <div className="command-field-group">
                <label className="cmd-input-label">New Password</label>
                <input
                  type="password"
                  className="command-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                />
              </div>

              <div className="command-field-group">
                <label className="cmd-input-label">Confirm New Password</label>
                <input
                  type="password"
                  className="command-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  required
                />
              </div>
            </div>

            <div className="cmd-action-align-right">
              <button
                type="submit"
                className="command-btn command-btn--primary"
                disabled={passwordLoading}
              >
                {passwordLoading ? "Updating..." : "Update Security Password"}
              </button>
            </div>
          </form>
        </section>

        {/* 3. NOTIFICATION ALERTS */}
        <section className="command-card cmd-settings-card">
          <div className="cmd-card-title-row">
            <span className="cmd-section-icon">🔔</span>
            <div>
              <h3>Campus Drive & Interview Alerts</h3>
              <p className="cmd-card-sub">Configure email and real-time reminders for placement drives.</p>
            </div>
          </div>

          <div className="cmd-settings-list">
            <IOSToggle
              label="New Job Openings"
              desc="Receive notifications when a company drive matches your target role and skills"
              checked={settings.newJobs}
              onChange={() => updateField("newJobs", !settings.newJobs)}
            />
            <IOSToggle
              label="Interview Practice Reminders"
              desc="Get daily reminders to solve the Question of the Day and maintain your streak"
              checked={settings.interviewReminders}
              onChange={() => updateField("interviewReminders", !settings.interviewReminders)}
            />
            <IOSToggle
              label="ATS Resume Audit Tips"
              desc="Alerts when ATS score drops below benchmark or missing keywords are detected"
              checked={settings.resumeTips}
              onChange={() => updateField("resumeTips", !settings.resumeTips)}
            />
          </div>
        </section>

        {/* 4. DATA MANAGEMENT & PRIVACY */}
        <section className="command-card cmd-settings-card">
          <div className="cmd-card-title-row">
            <span className="cmd-section-icon">🛡️</span>
            <div>
              <h3>Data Management & Export</h3>
              <p className="cmd-card-sub">Export or reset your local candidate configuration data.</p>
            </div>
          </div>

          <div className="cmd-danger-actions">
            <button type="button" className="command-btn command-btn--secondary" onClick={handleExportData}>
              📥 Export Candidate Preferences (JSON)
            </button>
            <button type="button" className="command-btn command-btn--secondary cmd-btn--danger" onClick={handleResetData}>
              ⚠️ Reset Preferences to Defaults
            </button>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
