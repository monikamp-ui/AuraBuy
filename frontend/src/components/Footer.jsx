import { Link } from "react-router-dom";
import { Mail, MapPin, Phone, Truck } from "lucide-react";
import auraBuyLogo from "../assets/aurabuy-logo.png";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-logo" style={{ marginBottom: 16 }}>
              <img
                src={auraBuyLogo}
                alt="AuraBuy logo"
                className="brand-mark brand-mark-footer"
              />
              <span className="brand-text" style={{ color: "#FFF1E6" }}>
                Aura<span>Buy</span>
              </span>
            </Link>
            <p style={{ color: "rgba(255,241,230,0.72)", fontSize: "0.93rem", maxWidth: 300, lineHeight: 1.65 }}>
              Your warm everyday destination for curated lifestyle goods and freshly crafted
              restaurant meals — delivered seamlessly with Pay on Delivery.
            </p>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                marginTop: 18,
                padding: "8px 14px",
                borderRadius: 999,
                backgroundColor: "rgba(255,241,230,0.1)",
                fontSize: "0.82rem",
                color: "#E8CFC0",
                fontWeight: 600,
              }}
            >
              <Truck size={15} /> Cash on Delivery Available
            </div>
          </div>

          <div>
            <h4>Shop & Dine</h4>
            <Link to="/shop" className="footer-link">All Products</Link>
            <Link to="/shop?category=electronics" className="footer-link">Electronics</Link>
            <Link to="/shop?category=fashion" className="footer-link">Fashion</Link>
            <Link to="/shop?category=home-essentials" className="footer-link">Home Essentials</Link>
            <Link to="/restaurants" className="footer-link">Order Food</Link>
          </div>

          <div>
            <h4>Account</h4>
            <Link to="/profile" className="footer-link">My Profile</Link>
            <Link to="/orders" className="footer-link">Track My Orders</Link>
            <Link to="/cart" className="footer-link">Shopping Bag</Link>
            <Link to="/login" className="footer-link">Sign In</Link>
            <Link to="/register" className="footer-link">Create Account</Link>
          </div>

          <div>
            <h4>Contact Us</h4>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, fontSize: "0.9rem", color: "rgba(255,241,230,0.78)" }}>
              <MapPin size={16} color="#E8CFC0" />
              <span>420 South Congress Ave, Austin, TX</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, fontSize: "0.9rem", color: "rgba(255,241,230,0.78)" }}>
              <Phone size={16} color="#E8CFC0" />
              <span>+1 (555) 284-9900</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.9rem", color: "rgba(255,241,230,0.78)" }}>
              <Mail size={16} color="#E8CFC0" />
              <span>hello@aurabuy.com</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} AuraBuy. All rights reserved.</span>
          <span>Crafted for effortless shopping & local dining.</span>
        </div>
      </div>
    </footer>
  );
}
