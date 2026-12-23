import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  signup,
  getGithubConfig,
  getGoogleConfig,
  getGoogleOAuthUrl,
  getGithubOAuthUrl,
  googleAuth,
  githubAuth,
  demoOAuth,
} from "../api/auth.js";
import { useTheme } from "../context/ThemeContext.jsx";
import "./AuthPage.css";

const TARGET_ROLE_CHIPS = [
  "Software Engineer",
  "Frontend Developer",
  "Backend Engineer",
  "Full Stack Developer",
  "Data Analyst",
  "DevOps Engineer",
  "System Engineer",
];

export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isDark, toggleTheme } = useTheme();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    college: "",
    branch: "",
    graduationYear: new Date().getFullYear() + 1,
    password: "",
    targetRole: "Software Engineer",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(null); // 'google' | 'github' | null
  const [setupModal, setSetupModal] = useState(null); // 'google' | 'github' | null
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const isValidPassword = form.password.length >= 6;
  const isValidName = form.name.trim().length >= 2;

  // Handle URL return parameters (?token=... or ?error=... or ?code=...)
  useEffect(() => {
    const token = searchParams.get("token");
    const provider = searchParams.get("provider") || "OAuth";
    const oauthError = searchParams.get("error");
    const code = searchParams.get("code");

    if (token) {
      const providerLabel = provider === "google" ? "Google" : provider === "github" ? "GitHub" : "OAuth";
      setToast({
        type: "success",
        message: `🎉 Account authenticated via ${providerLabel}! Redirecting to command center...`,
      });
      localStorage.setItem("token", token);
      const timer = setTimeout(() => {
        navigate("/dashboard");
      }, 700);
      return () => clearTimeout(timer);
    }

    if (oauthError) {
      const decodedError = decodeURIComponent(oauthError);
      setError(decodedError);
      setToast({
        type: "error",
        message: decodedError,
      });
    }

    // Direct code fallback handling if frontend route is hit with code
    if (code && !token) {
      const isGoogle = searchParams.get("scope")?.includes("google") || searchParams.get("state") === "signup";
      const targetProvider = isGoogle ? "google" : "github";
      setOauthLoading(targetProvider);
      const exchangePromise = targetProvider === "google" ? googleAuth({ code }) : githubAuth(code);

      exchangePromise
        .then((data) => {
          setToast({
            type: "success",
            message: "🎉 Authentication verified! Welcome to Placement Cell AI.",
          });
          localStorage.setItem("token", data.token);
          navigate("/dashboard");
        })
        .catch((err) => {
          const msg = err.message || "Failed to complete authentication.";
          setError(msg);
          setToast({ type: "error", message: msg });
        })
        .finally(() => {
          setOauthLoading(null);
        });
    }
  }, [searchParams, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValidName) {
      setError("Please provide your full legal or college candidate name.");
      return;
    }
    if (!isValidEmail) {
      setError("Please provide a valid college or personal email address.");
      return;
    }
    if (!isValidPassword) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const data = await signup(form);
      localStorage.setItem("token", data.token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to create account. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError("");
    setToast(null);
    setOauthLoading("google");

    try {
      const config = await getGoogleConfig();

      if (!config.configured) {
        setSetupModal("google");
        setOauthLoading(null);
        return;
      }

      // Trigger full OAuth redirect flow through backend
      window.location.href = getGoogleOAuthUrl("signup");
    } catch {
      // Backend server running old in-memory process or credentials missing
      setSetupModal("google");
      setToast({
        type: "error",
        message: "Server restart needed: Press Ctrl+C in your server terminal and run 'npm run dev' to activate Google OAuth.",
      });
      setOauthLoading(null);
    }
  };

  const handleGitHubAuth = async () => {
    setError("");
    setToast(null);
    setOauthLoading("github");

    try {
      const config = await getGithubConfig();

      if (!config.configured) {
        setSetupModal("github");
        setOauthLoading(null);
        return;
      }

      // Trigger full OAuth redirect flow through backend
      window.location.href = getGithubOAuthUrl("signup");
    } catch {
      setSetupModal("github");
      setToast({
        type: "error",
        message: "Server restart needed: Press Ctrl+C in your server terminal and run 'npm run dev' to activate GitHub OAuth.",
      });
      setOauthLoading(null);
    }
  };

  const handleDemoAuth = async (provider) => {
    setOauthLoading(provider);
    setError("");
    try {
      const data = await demoOAuth(provider);
      localStorage.setItem("token", data.token);
      setToast({
        type: "success",
        message: `🎉 Logged in via ${provider === "google" ? "Google" : "GitHub"}! Redirecting to command center...`,
      });
      setSetupModal(null);
      setTimeout(() => {
        navigate("/dashboard");
      }, 600);
    } catch {
      setError(
        "Please restart your server terminal (Ctrl+C, then 'npm run dev') so the authentication endpoints become active!"
      );
      setToast({
        type: "error",
        message: "Backend server restart required: Press Ctrl+C in server terminal and run 'npm run dev'.",
      });
    } finally {
      setOauthLoading(null);
    }
  };

  return (
    <div className="cmd-auth-split">
      {/* FLOATING TOAST NOTIFICATION */}
      {toast && (
        <div className="auth-toast-container">
          <div className={`auth-toast auth-toast--${toast.type}`} role="status">
            <span className="auth-toast__icon">
              {toast.type === "success" ? "✅" : "⚠️"}
            </span>
            <span className="auth-toast__text">{toast.message}</span>
            <button
              type="button"
              className="auth-toast__close"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Floating Theme Switcher */}
      <div className="auth-theme-floating">
        <button
          type="button"
          onClick={toggleTheme}
          className="theme-toggle-btn"
          title={isDark ? "Switch to Cozy Lavender (Light)" : "Switch to Futuristic AI (Dark)"}
          aria-label="Toggle visual theme"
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
      </div>

      {/* LEFT PREVIEW PANEL */}
      <div className="cmd-auth-left">
        <Link to="/" className="cmd-auth-brand">
          <span className="cmd-auth-mark">P</span>
          <div>
            <h2 className="cmd-auth-brand-name">Placement Cell AI</h2>
            <span className="cmd-auth-brand-sub">COMMAND CENTER</span>
          </div>
        </Link>

        <div className="cmd-auth-hero-preview">
          <div className="cmd-auth-ring-card">
            <div className="cmd-auth-ring">
              <span className="cmd-auth-ring-val">100%</span>
            </div>
            <div className="cmd-auth-ring-text">
              <strong>Account Setup & Context</strong>
              <span>Target Role & Skill Matching</span>
            </div>
          </div>

          <div className="cmd-auth-features-ticker">
            <div className="cmd-ticker-chip">💼 Real-Time Campus Application Pipeline</div>
            <div className="cmd-ticker-chip">🌐 GitHub, Google, LeetCode & CodeChef Hub Integration</div>
            <div className="cmd-ticker-chip">⚡ Automated Weak Area & Interview Gap Tracking</div>
          </div>

          <div className="cmd-auth-quote">
            <p className="quote-text">
              “Set your target role today. Track your placement milestones with deterministic evaluation and comprehensive ATS resume feedback.”
            </p>
            <span>— Designed with care for aspiring engineers</span>
          </div>
        </div>

        <div className="cmd-auth-foot-tag">
          <span>AI Placement Command Center • Built by CSE Senior</span>
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div className="cmd-auth-right">
        <div className="cmd-auth-form-card">
          <div className="cmd-auth-form-head">
            <span className="command-profile-eyebrow">Candidate Registration</span>
            <h1 className="cmd-auth-title editorial-title">Create Placement Account</h1>
            <p className="cmd-auth-sub">Initialize your placement profile to unlock personalized ATS reviews and role practice.</p>
          </div>

          {/* SOCIAL AUTH BUTTONS (GOOGLE & GITHUB) */}
          <div className="cmd-social-btns">
            <button
              type="button"
              className={`cmd-social-btn ${oauthLoading === "google" ? "cmd-social-btn--loading" : ""}`}
              onClick={handleGoogleAuth}
              disabled={Boolean(oauthLoading) || loading}
              id="signup-google-oauth-btn"
              title="Continue with Google"
            >
              {oauthLoading === "google" ? (
                <span className="oauth-spinner" aria-hidden="true" />
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" className="cmd-social-btn__icon" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                </svg>
              )}
              <span>{oauthLoading === "google" ? "Connecting Google..." : "Continue with Google"}</span>
            </button>

            <button
              type="button"
              className={`cmd-social-btn ${oauthLoading === "github" ? "cmd-social-btn--loading" : ""}`}
              onClick={handleGitHubAuth}
              disabled={Boolean(oauthLoading) || loading}
              id="signup-github-oauth-btn"
              title="Continue with GitHub"
            >
              {oauthLoading === "github" ? (
                <span className="oauth-spinner" aria-hidden="true" />
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="cmd-social-btn__icon" aria-hidden="true">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
              )}
              <span>{oauthLoading === "github" ? "Connecting GitHub..." : "Continue with GitHub"}</span>
            </button>
          </div>

          <div className="ats-divider">— or register with college details —</div>

          <form onSubmit={handleSubmit} className="cmd-auth-form">
            <div className="command-field-group">
              <label className="cmd-input-label">
                <span>Full Legal Name</span>
                {isValidName && <span className="cmd-check-badge">✓ Valid</span>}
              </label>
              <input
                name="name"
                className="command-input"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="Candidate name as per college record"
              />
            </div>

            <div className="command-grid-2col">
              <div className="command-field-group">
                <label className="cmd-input-label">
                  <span>Email Address</span>
                  {isValidEmail && <span className="cmd-check-badge">✓ Valid</span>}
                </label>
                <input
                  type="email"
                  name="email"
                  className={`command-input ${isValidEmail ? "command-input--valid" : ""}`}
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="candidate@college.edu"
                />
              </div>

              <div className="command-field-group">
                <label className="cmd-input-label">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  className="command-input"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div className="command-grid-2col">
              <div className="command-field-group">
                <label className="cmd-input-label">College / University</label>
                <input
                  name="college"
                  className="command-input"
                  value={form.college}
                  onChange={handleChange}
                  required
                  placeholder="e.g. National Institute of Tech"
                />
              </div>

              <div className="command-field-group">
                <label className="cmd-input-label">Branch & Year</label>
                <input
                  name="branch"
                  className="command-input"
                  value={form.branch}
                  onChange={handleChange}
                  placeholder="e.g. CSE / IT"
                />
              </div>
            </div>

            {/* TARGET ROLE SELECTION CHIPS */}
            <div className="command-field-group">
              <label className="cmd-input-label">Primary Target Role</label>
              <div className="cmd-target-chips">
                {TARGET_ROLE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className={`cmd-target-chip ${form.targetRole === chip ? "cmd-target-chip--active" : ""}`}
                    onClick={() => setForm({ ...form, targetRole: chip })}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="command-field-group">
              <label className="cmd-input-label">
                <span>Password</span>
                {isValidPassword && <span className="cmd-check-badge">✓ Valid</span>}
              </label>
              <input
                type="password"
                name="password"
                className={`command-input ${isValidPassword ? "command-input--valid" : ""}`}
                value={form.password}
                onChange={handleChange}
                required
                placeholder="At least 6 characters"
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div className="ats-error-banner" role="alert">
                <span>⚠️ {error}</span>
              </div>
            )}

            <button type="submit" className="command-btn command-btn--primary cmd-auth-submit" disabled={loading || Boolean(oauthLoading)}>
              {loading ? "Creating Account..." : "Initialize Placement Profile →"}
            </button>
          </form>

          <p className="cmd-auth-switch">
            Already registered? <Link to="/login">Log in here</Link>
          </p>
        </div>
      </div>

      {/* OAUTH SETUP MODAL (FOR MISSING CONFIG) */}
      {setupModal && (
        <div className="auth-modal-backdrop" onClick={() => setSetupModal(null)}>
          <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="auth-modal-head">
              <span className="auth-modal-icon">{setupModal === "google" ? "🌐" : "🐙"}</span>
              <h3>{setupModal === "google" ? "Google" : "GitHub"} OAuth Setup Required</h3>
            </div>
            <p className="auth-modal-desc">
              {setupModal === "google"
                ? "Google authentication requires OAuth 2.0 Web Application credentials in server/.env, OR you can test immediately with one-click Demo OAuth."
                : "GitHub OAuth requires registered application credentials in server/.env, OR you can test immediately with one-click Demo OAuth."}
            </p>
            <div className="auth-config-box">
              <strong>1. For instant testing without external API keys:</strong>
              <p className="auth-config-tip">
                Click <strong>"⚡ Test with Instant Demo"</strong> below to create a realistic candidate profile in MongoDB and authenticate immediately.
              </p>

              <strong>2. Or configure live credentials in server/.env:</strong>
              <code>
                {setupModal === "google" ? (
                  <>
                    GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com<br />
                    GOOGLE_CLIENT_SECRET=your_google_client_secret<br />
                    GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
                  </>
                ) : (
                  <>
                    GITHUB_CLIENT_ID=your_github_client_id<br />
                    GITHUB_CLIENT_SECRET=your_github_client_secret<br />
                    GITHUB_CALLBACK_URL=http://localhost:5000/api/auth/github/callback
                  </>
                )}
              </code>
              <p className="auth-config-tip">
                🔄 <em>Important:</em> After modifying <code>server/.env</code> or code, restart your backend server terminal (press <code>Ctrl+C</code>, then <code>npm run dev</code>).
              </p>
            </div>
            <div className="auth-modal-actions">
              <button
                type="button"
                className="command-btn command-btn--secondary"
                onClick={() => setSetupModal(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="command-btn command-btn--primary"
                onClick={() => handleDemoAuth(setupModal)}
                disabled={Boolean(oauthLoading)}
              >
                {oauthLoading === setupModal ? "Authenticating..." : `⚡ Test Demo ${setupModal === "google" ? "Google" : "GitHub"}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
