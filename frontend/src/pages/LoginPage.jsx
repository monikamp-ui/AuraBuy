import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import auraBuyLogo from "../assets/aurabuy-logo.png";

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email/username and password.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.display_name}!`, "success");
      navigate(user.is_admin && redirectTo === "/" ? "/admin" : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-shell fade-in" style={{ display: "grid", placeItems: "center" }}>
      <div
        className="card"
        style={{
          width: "100%",
          maxWidth: 460,
          padding: "42px 38px",
          borderRadius: "var(--radius-xl)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <img
            src={auraBuyLogo}
            alt="AuraBuy logo"
            className="brand-mark brand-mark-lg"
          />
          <h1 style={{ fontSize: "2rem", marginBottom: 8 }}>Welcome Back</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.94rem" }}>
            Sign in to access your saved cart, orders, and addresses.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email or Username</label>
            <input
              type="text"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: "100%", marginTop: 6 }}
            disabled={submitting}
          >
            <LogIn size={18} />
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div
          style={{
            marginTop: 24,
            padding: 14,
            borderRadius: 12,
            backgroundColor: "var(--bg-soft)",
            fontSize: "0.8rem",
            color: "var(--text-muted)",
            lineHeight: 1.55,
          }}
        >
          <strong style={{ color: "var(--color-dark)", display: "block", marginBottom: 4 }}>
            Demo Seed Accounts
          </strong>
          Customer: <code>maya@aurabuy.com</code> / <code>Customer@1234</code>
          <br />
          Admin: <code>admin@aurabuy.com</code> / <code>Admin@1234</code>
        </div>

        <p style={{ textAlign: "center", marginTop: 22, fontSize: "0.9rem", color: "var(--text-muted)" }}>
          New to AuraBuy?{" "}
          <Link to="/register" style={{ color: "var(--color-accent)", fontWeight: 700 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
