import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import auraBuyLogo from "../assets/aurabuy-logo.png";

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      navigate("/shop");
    } else {
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    }
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    setMobileOpen(false);
    showToast("You have been signed out.", "info");
    navigate("/");
  };

  const initials = (user?.display_name || user?.email || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
          <img src={auraBuyLogo} alt="AuraBuy logo" className="brand-mark" />
          <span className="brand-text">
            Aura<span>Buy</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Home
          </NavLink>
          <NavLink to="/shop" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Shop
          </NavLink>
          <NavLink
            to="/restaurants"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Restaurants
          </NavLink>
          {isAuthenticated && (
            <NavLink
              to="/orders"
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              My Orders
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <form onSubmit={handleSearch} className="nav-search">
            <Search size={16} className="nav-search-icon" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
            />
          </form>

          <Link to="/cart" className="cart-btn" aria-label={`Cart with ${cart.total_count} items`}>
            <ShoppingBag size={19} />
            {cart.total_count > 0 && <span className="cart-count">{cart.total_count}</span>}
          </Link>

          {isAuthenticated ? (
            <div className="user-menu-wrapper" ref={dropdownRef}>
              <button
                type="button"
                className="user-pill"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
              >
                <span className="user-avatar">{initials}</span>
                <span style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {user?.display_name?.split(" ")[0] || "Account"}
                </span>
              </button>

              {menuOpen && (
                <div className="user-dropdown">
                  <div className="user-dropdown-header">
                    <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{user?.display_name}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {user?.email}
                    </div>
                  </div>
                  <Link
                    to="/profile"
                    className="user-dropdown-item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <User size={16} /> My Profile
                  </Link>
                  <Link
                    to="/orders"
                    className="user-dropdown-item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Package size={16} /> My Orders
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="user-dropdown-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <LayoutDashboard size={16} /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    className="user-dropdown-item danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            className="mobile-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <div className={`mobile-drawer ${mobileOpen ? "open" : ""}`}>
        <form onSubmit={handleSearch} style={{ marginBottom: 16, position: "relative" }}>
          <Search
            size={16}
            style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-subtle)" }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 40, borderRadius: 999 }}
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <NavLink to="/" end className="nav-link" onClick={() => setMobileOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/shop" className="nav-link" onClick={() => setMobileOpen(false)}>
            Shop
          </NavLink>
          <NavLink to="/restaurants" className="nav-link" onClick={() => setMobileOpen(false)}>
            Restaurants
          </NavLink>
          <NavLink to="/cart" className="nav-link" onClick={() => setMobileOpen(false)}>
            Cart ({cart.total_count})
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/orders" className="nav-link" onClick={() => setMobileOpen(false)}>
                My Orders
              </NavLink>
              <NavLink to="/profile" className="nav-link" onClick={() => setMobileOpen(false)}>
                Profile
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className="nav-link" onClick={() => setMobileOpen(false)}>
                  Admin Dashboard
                </NavLink>
              )}
              <button
                type="button"
                className="btn btn-danger btn-sm"
                style={{ marginTop: 10, justifyContent: "center" }}
                onClick={handleLogout}
              >
                Sign Out
              </button>
            </>
          ) : (
            <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
              <Link
                to="/login"
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
                onClick={() => setMobileOpen(false)}
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={() => setMobileOpen(false)}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
