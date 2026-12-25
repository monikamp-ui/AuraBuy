import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="container page-shell fade-in" style={{ display: "grid", placeItems: "center" }}>
      <div className="empty-state" style={{ maxWidth: 540, width: "100%" }}>
        <div className="empty-icon">
          <Compass size={32} />
        </div>
        <div
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "4rem",
            fontWeight: 700,
            color: "var(--color-accent)",
            lineHeight: 1,
            marginBottom: 10,
          }}
        >
          404
        </div>
        <h1 style={{ fontSize: "1.9rem", marginBottom: 12 }}>Page Not Found</h1>
        <p style={{ color: "var(--text-muted)", marginBottom: 28 }}>
          The page you are looking for doesn&rsquo;t exist or may have moved. Head back to explore
          AuraBuy&rsquo;s products and restaurants.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/" className="btn btn-primary">
            Back to Home
          </Link>
          <Link to="/shop" className="btn btn-outline">
            Explore Shop
          </Link>
          <Link to="/restaurants" className="btn btn-soft">
            Order Food
          </Link>
        </div>
      </div>
    </div>
  );
}
