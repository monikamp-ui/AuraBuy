import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LayoutDashboard, Lock, MapPin, Package, Plus, Trash2, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../services/api";

const EMPTY_ADDR = {
  label: "Home",
  recipient_name: "",
  phone: "",
  street_address: "",
  city: "",
  state: "",
  postal_code: "",
  is_default: false,
};

export default function ProfilePage() {
  const { user, isAdmin, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    username: user?.username || "",
    phone: user?.phone || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    new_password_confirm: "",
  });
  const [savingPw, setSavingPw] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);

  const loadAddresses = () => {
    api
      .get("/auth/addresses/")
      .then((list) => setAddresses(Array.isArray(list) ? list : []))
      .catch(() => {});
  };

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || "",
        username: user.username || "",
        phone: user.phone || "",
      });
    }
    loadAddresses();
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      showToast("Profile updated successfully.", "success");
    } catch (err) {
      showToast(err.message || "Failed to update profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.new_password_confirm) {
      showToast("New passwords do not match.", "error");
      return;
    }
    setSavingPw(true);
    try {
      await api.post("/auth/change-password/", pwForm);
      showToast("Password changed successfully.", "success");
      setPwForm({ current_password: "", new_password: "", new_password_confirm: "" });
    } catch (err) {
      showToast(err.message || "Failed to update password.", "error");
    } finally {
      setSavingPw(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await api.post("/auth/addresses/", addrForm);
      showToast("Delivery address saved.", "success");
      setAddrForm(EMPTY_ADDR);
      setShowAddrForm(false);
      loadAddresses();
    } catch (err) {
      showToast(err.message || "Could not save address.", "error");
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/auth/addresses/${id}/`);
      showToast("Address removed.", "info");
      loadAddresses();
    } catch (err) {
      showToast(err.message || "Could not remove address.", "error");
    }
  };

  return (
    <div className="container page-shell fade-in">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 28,
        }}
      >
        <div>
          <span className="section-eyebrow">My Account</span>
          <h1 className="section-title">Welcome, {user?.display_name}</h1>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link to="/orders" className="btn btn-outline btn-sm">
            <Package size={15} /> My Orders
          </Link>
          {isAdmin && (
            <Link to="/admin" className="btn btn-primary btn-sm">
              <LayoutDashboard size={15} /> Admin Dashboard
            </Link>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ gap: 26, alignItems: "start" }}>
        {/* Personal Info */}
        <div className="card" style={{ padding: 28 }}>
          <h3 style={{ fontSize: "1.35rem", marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <User size={18} color="var(--color-accent)" /> Personal Details
          </h3>
          <form onSubmit={handleSaveProfile}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" value={user?.email || ""} disabled />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Username</label>
                <input
                  type="text"
                  className="form-input"
                  value={profileForm.username}
                  onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="tel"
                className="form-input"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </div>

        {/* Password Security */}
        <div className="card" style={{ padding: 28 }}>
          <h3 style={{ fontSize: "1.35rem", marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Lock size={18} color="var(--color-accent)" /> Security &amp; Password
          </h3>
          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-input"
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Min. 8 characters"
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                value={pwForm.new_password_confirm}
                onChange={(e) =>
                  setPwForm({ ...pwForm, new_password_confirm: e.target.value })
                }
                required
              />
            </div>
            <button type="submit" className="btn btn-outline" disabled={savingPw}>
              {savingPw ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>

      {/* Saved Addresses */}
      <div className="card" style={{ padding: 28, marginTop: 26 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <h3 style={{ fontSize: "1.35rem", display: "flex", alignItems: "center", gap: 8 }}>
            <MapPin size={18} color="var(--color-accent)" /> Saved Delivery Addresses
          </h3>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => setShowAddrForm((v) => !v)}
          >
            <Plus size={15} /> {showAddrForm ? "Close" : "Add Address"}
          </button>
        </div>

        {showAddrForm && (
          <form
            onSubmit={handleAddAddress}
            style={{
              padding: 20,
              borderRadius: 16,
              backgroundColor: "var(--bg-soft)",
              marginBottom: 22,
            }}
          >
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">Label</label>
                <select
                  className="form-select"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                >
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Recipient Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={addrForm.recipient_name}
                  onChange={(e) => setAddrForm({ ...addrForm, recipient_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Street Address *</label>
              <input
                type="text"
                className="form-input"
                value={addrForm.street_address}
                onChange={(e) => setAddrForm({ ...addrForm, street_address: e.target.value })}
                required
              />
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">City *</label>
                <input
                  type="text"
                  className="form-input"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">State *</label>
                <input
                  type="text"
                  className="form-input"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code *</label>
                <input
                  type="text"
                  className="form-input"
                  value={addrForm.postal_code}
                  onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })}
                  required
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.9rem" }}>
                <input
                  type="checkbox"
                  checked={addrForm.is_default}
                  onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })}
                />
                Set as default delivery address
              </label>
              <button type="submit" className="btn btn-primary btn-sm">
                Save Address
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No saved addresses yet.</p>
        ) : (
          <div className="grid-2" style={{ gap: 16 }}>
            {addresses.map((addr) => (
              <div
                key={addr.id}
                style={{
                  padding: 18,
                  borderRadius: 16,
                  border: "1px solid var(--border-soft)",
                  backgroundColor: "var(--bg-main)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                    <strong>{addr.label}</strong>
                    {addr.is_default && <span className="badge badge-accent">Default</span>}
                  </div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 500 }}>{addr.recipient_name}</div>
                  <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                    {addr.street_address}, {addr.city}, {addr.state} {addr.postal_code}
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-subtle)", marginTop: 4 }}>
                    {addr.phone}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  style={{ color: "var(--status-error)" }}
                  onClick={() => handleDeleteAddress(addr.id)}
                  aria-label="Delete address"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
