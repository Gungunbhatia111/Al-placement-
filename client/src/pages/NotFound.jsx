import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        textAlign: "center",
        background: "var(--bg-primary, #0f172a)",
        color: "var(--text-primary, #f8fafc)",
      }}
    >
      <h1 style={{ fontSize: "4rem", margin: 0, lineHeight: 1 }}>404</h1>
      <h2 style={{ marginTop: "0.75rem", marginBottom: "0.5rem" }}>Page Not Found</h2>
      <p style={{ color: "var(--text-secondary, #94a3b8)", maxWidth: 420, marginBottom: "1.5rem" }}>
        The page you are looking for does not exist or has been moved.
      </p>
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <Link to="/dashboard" className="command-btn command-btn--primary">
          Go to Dashboard
        </Link>
        <Link to="/" className="command-btn command-btn--secondary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
