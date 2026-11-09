
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Compass, LockKeyhole, Mail, ArrowRight } from "lucide-react";
import { adminLogin } from "../services/adminApi";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await adminLogin(email.trim(), password);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <a href="/" className="admin-login-brand">
          <span className="admin-brand-icon">
            <Compass size={26} />
          </span>
          <span>
            SGV <strong>TRAVELS</strong>
            <small>ADMINISTRATION</small>
          </span>
        </a>

        <div className="admin-login-heading">
          <span>ADMIN PORTAL</span>
          <h1>Welcome back</h1>
          <p>Sign in to manage your travel website.</p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="admin-error" role="alert">
              {error}
            </div>
          )}

          <label htmlFor="admin-email">Email address</label>
          <div className="admin-input-wrap">
            <Mail size={18} />
            <input
              id="admin-email"
              type="email"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
              disabled={loading}
            />
          </div>

          <label htmlFor="admin-password">Password</label>
          <div className="admin-input-wrap">
            <LockKeyhole size={18} />
            <input
              id="admin-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="admin-login-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in to dashboard"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <a href="/" className="admin-back-link">
          ← Back to SGV TRAVELS website
        </a>

        <p className="admin-login-footer">
          Restricted access · Authorized administrators only
        </p>
      </div>
    </main>
  );
}
