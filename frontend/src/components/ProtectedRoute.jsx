import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LoadingState } from "./LoadingState";

export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Checking your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return children;
}

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Verifying admin access..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="container page-shell">
        <div className="empty-state" style={{ maxWidth: 520, margin: "60px auto" }}>
          <h2 style={{ fontSize: "1.8rem", marginBottom: 10 }}>Admin Access Required</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: 24 }}>
            This dashboard is restricted to authorized AuraBuy administrators.
          </p>
          <a href="/" className="btn btn-primary">
            Return Home
          </a>
        </div>
      </div>
    );
  }

  return children;
}
