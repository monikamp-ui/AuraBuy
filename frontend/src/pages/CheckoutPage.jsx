import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  MapPin,
  Package,
  ShieldCheck,
  Tag,
  Truck,
} from "lucide-react";
import { EmptyState, LoadingState } from "../components/LoadingState";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api, formatMoney } from "../services/api";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, loading, fetchCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const orderType = searchParams.get("type") === "food" ? "food" : "product";
  const items = orderType === "product" ? cart.product_items : cart.food_items;
  const subtotal = Number(orderType === "product" ? cart.product_subtotal : cart.food_subtotal);
  const deliveryFee = Number(
    orderType === "product" ? cart.product_delivery_fee : cart.food_delivery_fee
  );

  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({
    full_name: user?.display_name || "",
    phone: user?.phone || "",
    street_address: "",
    city: "",
    state: "",
    postal_code: "",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    api
      .get("/auth/addresses/")
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setAddresses(arr);
        const def = arr.find((a) => a.is_default) || arr[0];
        if (def) {
          setForm((prev) => ({
            ...prev,
            full_name: def.recipient_name || prev.full_name,
            phone: def.phone || prev.phone,
            street_address: def.street_address,
            city: def.city,
            state: def.state,
            postal_code: def.postal_code,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const applyAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      full_name: addr.recipient_name,
      phone: addr.phone,
      street_address: addr.street_address,
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
    }));
    setErrors({});
  };

  const handleApplyPromo = async () => {
    setPromoError("");
    if (!promoInput.trim()) {
      setPromoError("Enter a promo code first.");
      return;
    }
    try {
      const res = await api.post("/offers/validate/", {
        code: promoInput.trim(),
        order_type: orderType,
        subtotal,
      });
      setAppliedPromo(res);
      showToast(`Promo code ${res.promo_code} applied!`, "success");
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.message || "Invalid promo code.");
    }
  };

  const discount = appliedPromo ? Number(appliedPromo.discount_amount) : 0;
  const grandTotal = Math.max(0, subtotal - discount + deliveryFee);

  const validate = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = "Full name is required.";
    if (!form.phone.trim() || form.phone.replace(/\D/g, "").length < 7)
      e.phone = "Enter a valid phone number.";
    if (!form.street_address.trim()) e.street_address = "Street address is required.";
    if (!form.city.trim()) e.city = "City is required.";
    if (!form.state.trim()) e.state = "State is required.";
    if (!form.postal_code.trim()) e.postal_code = "Postal code is required.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const order = await api.post("/orders/place/", {
        order_type: orderType,
        ...form,
        promo_code: appliedPromo?.promo_code || "",
      });
      setPlacedOrder(order);
      await fetchCart();
      showToast(`Order ${order.order_number} confirmed!`, "success");
    } catch (err) {
      showToast(err.message || "Unable to place order. Please review your cart.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="container page-shell fade-in">
        <div
          className="card"
          style={{
            maxWidth: 640,
            margin: "24px auto",
            padding: "48px 40px",
            textAlign: "center",
            borderRadius: "var(--radius-xl)",
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              backgroundColor: "var(--status-success-bg)",
              color: "var(--status-success)",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 22px",
            }}
          >
            <CheckCircle2 size={38} />
          </div>
          <span className="badge badge-success" style={{ marginBottom: 14 }}>
            Order Confirmed
          </span>
          <h1 style={{ fontSize: "2.25rem", marginBottom: 12 }}>Thank You for Your Order!</h1>
          <p style={{ color: "var(--text-muted)", marginBottom: 26, lineHeight: 1.65 }}>
            Your {placedOrder.order_type === "food" ? "restaurant food order" : "shopping order"}{" "}
            has been saved to our system and will be prepared shortly.
          </p>

          <div
            style={{
              backgroundColor: "var(--bg-soft)",
              borderRadius: 16,
              padding: 22,
              textAlign: "left",
              marginBottom: 28,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ color: "var(--text-muted)" }}>Order ID</span>
              <strong style={{ fontSize: "1.05rem" }}>{placedOrder.order_number}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ color: "var(--text-muted)" }}>Payment Method</span>
              <strong>Cash on Delivery</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ color: "var(--text-muted)" }}>Delivery Address</span>
              <span style={{ textAlign: "right", maxWidth: 280 }}>
                {placedOrder.street_address}, {placedOrder.city}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: 12,
                borderTop: "1px solid var(--border-soft)",
                fontSize: "1.15rem",
                fontWeight: 700,
              }}
            >
              <span>Total Due on Delivery</span>
              <span>{formatMoney(placedOrder.total_amount)}</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/orders" className="btn btn-primary btn-lg">
              Track My Order
            </Link>
            <button
              type="button"
              className="btn btn-outline btn-lg"
              onClick={() => navigate(placedOrder.order_type === "food" ? "/restaurants" : "/shop")}
            >
              Continue {placedOrder.order_type === "food" ? "Browsing Food" : "Shopping"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Preparing checkout..." />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container page-shell">
        <EmptyState
          icon={<Package size={28} />}
          title={`No ${orderType === "food" ? "food" : "shopping"} items to check out`}
          description="Add items to your cart first before proceeding to checkout."
          action={
            <Link
              to={orderType === "food" ? "/restaurants" : "/shop"}
              className="btn btn-primary"
            >
              {orderType === "food" ? "Browse Restaurants" : "Explore Shop"}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container page-shell fade-in">
      <div style={{ marginBottom: 28 }}>
        <span className="section-eyebrow">
          {orderType === "food" ? "Food Delivery Checkout" : "Shopping Checkout"}
        </span>
        <h1 className="section-title">Delivery &amp; Order Confirmation</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.4fr) minmax(320px, 1fr)",
          gap: 30,
          alignItems: "start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {addresses.length > 0 && (
            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ fontSize: "1.2rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                <MapPin size={18} color="var(--color-accent)" /> Saved Addresses
              </h3>
              <div className="grid-2" style={{ gap: 12 }}>
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applyAddress(addr)}
                    className="card"
                    style={{
                      padding: 14,
                      textAlign: "left",
                      backgroundColor:
                        form.street_address === addr.street_address
                          ? "var(--bg-soft)"
                          : "#FFFFFF",
                      borderColor:
                        form.street_address === addr.street_address
                          ? "var(--color-accent)"
                          : "var(--border-soft)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <strong style={{ fontSize: "0.9rem" }}>{addr.label}</strong>
                      {addr.is_default && <span className="badge badge-beige">Default</span>}
                    </div>
                    <div style={{ fontSize: "0.83rem", color: "var(--text-muted)" }}>
                      {addr.recipient_name} · {addr.street_address}, {addr.city}, {addr.state}{" "}
                      {addr.postal_code}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="card" style={{ padding: 28 }}>
            <h3 style={{ fontSize: "1.3rem", marginBottom: 18 }}>Recipient &amp; Delivery Details</h3>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  className={`form-input ${errors.full_name ? "error" : ""}`}
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Enter your full name"
                />
                {errors.full_name && <span className="form-error">{errors.full_name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <input
                  type="tel"
                  className={`form-input ${errors.phone ? "error" : ""}`}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 555 000 0000"
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Street Address *</label>
              <input
                type="text"
                className={`form-input ${errors.street_address ? "error" : ""}`}
                value={form.street_address}
                onChange={(e) => setForm({ ...form, street_address: e.target.value })}
                placeholder="House no., street name, apartment or suite"
              />
              {errors.street_address && <span className="form-error">{errors.street_address}</span>}
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">City *</label>
                <input
                  type="text"
                  className={`form-input ${errors.city ? "error" : ""}`}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
                {errors.city && <span className="form-error">{errors.city}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">State *</label>
                <input
                  type="text"
                  className={`form-input ${errors.state ? "error" : ""}`}
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
                {errors.state && <span className="form-error">{errors.state}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code *</label>
                <input
                  type="text"
                  className={`form-input ${errors.postal_code ? "error" : ""}`}
                  value={form.postal_code}
                  onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                />
                {errors.postal_code && <span className="form-error">{errors.postal_code}</span>}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Delivery Notes (optional)</label>
              <textarea
                rows={3}
                className="form-textarea"
                placeholder={
                  orderType === "food"
                    ? "Gate code, cutlery preference, or spice note..."
                    : "Preferred drop-off spot or gate instructions..."
                }
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <div className="card" style={{ padding: 26 }}>
            <h3 style={{ fontSize: "1.25rem", marginBottom: 14 }}>Payment Method</h3>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: 18,
                borderRadius: 16,
                border: "2px solid var(--color-accent)",
                backgroundColor: "var(--bg-soft)",
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: "var(--color-dark)",
                  color: "#FFF1E6",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <Truck size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: "1rem" }}>
                  Cash on Delivery / Pay on Delivery
                </div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  No online payment gateway required. Pay in cash when your order arrives safely at
                  your door.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="card" style={{ padding: 28, position: "sticky", top: 98 }}>
          <h3 style={{ fontSize: "1.35rem", marginBottom: 16 }}>Order Summary</h3>
          {orderType === "food" && cart.food_restaurant && (
            <div className="badge badge-beige" style={{ marginBottom: 16 }}>
              From {cart.food_restaurant.name}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20, maxHeight: 280, overflowY: "auto" }}>
            {items.map((item) => (
              <div
                key={item.id}
                style={{ display: "flex", alignItems: "center", gap: 12 }}
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover" }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "0.88rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    Qty {item.quantity} × {formatMoney(item.unit_price)}
                  </div>
                </div>
                <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                  {formatMoney(item.line_total)}
                </span>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div style={{ paddingTop: 14, borderTop: "1px solid var(--border-soft)", marginBottom: 16 }}>
            <label className="form-label" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <Tag size={14} color="var(--color-accent)" /> Promo Code
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                className="form-input"
                style={{ padding: "9px 12px", textTransform: "uppercase" }}
                placeholder="e.g. AURA15 or FEAST20"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={handleApplyPromo}
              >
                Apply
              </button>
            </div>
            {promoError && <span className="form-error" style={{ marginTop: 6, display: "block" }}>{promoError}</span>}
            {appliedPromo && (
              <div style={{ marginTop: 8, fontSize: "0.82rem", color: "var(--status-success)", fontWeight: 600 }}>
                ✓ {appliedPromo.promo_code} applied ({appliedPromo.discount_percent}% off)
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 14, borderTop: "1px solid var(--border-soft)", marginBottom: 22 }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.93rem" }}>
              <span>Subtotal</span>
              <span>{formatMoney(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--status-success)", fontSize: "0.93rem", fontWeight: 600 }}>
                <span>Discount ({appliedPromo.promo_code})</span>
                <span>-{formatMoney(discount)}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.93rem" }}>
              <span>{orderType === "product" ? "Shipping" : "Delivery Fee"}</span>
              <span>{deliveryFee === 0 ? "Free" : formatMoney(deliveryFee)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "1.22rem",
                fontWeight: 700,
                paddingTop: 12,
                borderTop: "1px solid var(--border-soft)",
              }}
            >
              <span>Total</span>
              <span>{formatMoney(grandTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: "100%" }}
            disabled={submitting}
          >
            <ShieldCheck size={18} />
            {submitting ? "Placing Order..." : `Place Order · ${formatMoney(grandTotal)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
