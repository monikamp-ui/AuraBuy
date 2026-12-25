import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import { EmptyState, LoadingState } from "../components/LoadingState";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { formatMoney } from "../services/api";

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const { cart, loading, updateItemQuantity, removeItem, clearCart } = useCart();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab =
    searchParams.get("tab") === "food" ||
    (cart.product_count === 0 && cart.food_count > 0)
      ? "food"
      : "product";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "food" || t === "product") {
      setActiveTab(t);
    } else if (cart.product_count === 0 && cart.food_count > 0) {
      setActiveTab("food");
    }
  }, [searchParams, cart.product_count, cart.food_count]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  if (!isAuthenticated) {
    return (
      <div className="container page-shell fade-in">
        <EmptyState
          icon={<ShoppingBag size={28} />}
          title="Sign in to view your cart"
          description="AuraBuy saves your shopping bag and food orders securely in our database so they stay synced across every refresh."
          action={
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <Link to="/login" state={{ from: "/cart" }} className="btn btn-primary">
                Log In
              </Link>
              <Link to="/register" className="btn btn-outline">
                Create Account
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  if (loading && cart.total_count === 0) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading your saved cart..." />
      </div>
    );
  }

  const handleQty = async (item, nextQty) => {
    setBusyId(item.id);
    try {
      await updateItemQuantity(item.id, nextQty);
    } catch (err) {
      showToast(err.message || "Unable to update quantity.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (item) => {
    setBusyId(item.id);
    try {
      await removeItem(item.id);
      showToast(`Removed "${item.name}" from your cart.`, "info");
    } catch (err) {
      showToast(err.message || "Unable to remove item.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async (type) => {
    try {
      await clearCart(type);
      showToast("Cart cleared.", "info");
    } catch (err) {
      showToast(err.message || "Failed to clear cart.", "error");
    }
  };

  const hasBoth = cart.product_count > 0 && cart.food_count > 0;
  const items = activeTab === "product" ? cart.product_items : cart.food_items;
  const subtotal = activeTab === "product" ? cart.product_subtotal : cart.food_subtotal;
  const deliveryFee =
    activeTab === "product" ? cart.product_delivery_fee : cart.food_delivery_fee;
  const total = activeTab === "product" ? cart.product_total : cart.food_total;
  const minOrderMet =
    activeTab === "product" ||
    !cart.food_restaurant ||
    Number(subtotal) >= Number(cart.food_restaurant.min_order);

  const amountToFreeShip = Math.max(
    0,
    Number(cart.free_shipping_threshold || 75) - Number(cart.product_subtotal || 0)
  );

  return (
    <div className="container page-shell fade-in">
      <div style={{ marginBottom: 24 }}>
        <span className="section-eyebrow">Your AuraBuy Bag</span>
        <h1 className="section-title">Cart &amp; Checkout</h1>
      </div>

      {hasBoth && (
        <div className="alert alert-info">
          <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Separate checkout for products &amp; food:</strong> Because retail parcels ship
            in 3–5 days while restaurant dishes arrive hot in 25–40 minutes, please place your{" "}
            <strong>Shopping Bag</strong> and <strong>Food Order</strong> as two separate Cash on
            Delivery checkouts.
          </div>
        </div>
      )}

      {/* Bag Tabs */}
      <div className="filter-pills" style={{ marginBottom: 28 }}>
        <button
          type="button"
          className={`pill-btn ${activeTab === "product" ? "active" : ""}`}
          onClick={() => switchTab("product")}
          style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <ShoppingBag size={16} /> Shopping Bag ({cart.product_count})
        </button>
        <button
          type="button"
          className={`pill-btn ${activeTab === "food" ? "active" : ""}`}
          onClick={() => switchTab("food")}
          style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <UtensilsCrossed size={16} /> Food Order Bag ({cart.food_count})
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={
            activeTab === "product" ? (
              <ShoppingBag size={28} />
            ) : (
              <UtensilsCrossed size={28} />
            )
          }
          title={
            activeTab === "product"
              ? "Your shopping bag is empty"
              : "Your food order bag is empty"
          }
          description={
            activeTab === "product"
              ? "Browse curated electronics, fashion, home essentials, beauty, and accessories."
              : "Explore local restaurants and pick something warm and delicious."
          }
          action={
            <Link
              to={activeTab === "product" ? "/shop" : "/restaurants"}
              className="btn btn-primary"
            >
              {activeTab === "product" ? "Explore Products" : "Browse Restaurants"}
            </Link>
          }
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.55fr) minmax(300px, 1fr)",
            gap: 28,
            alignItems: "start",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {activeTab === "food" && cart.food_restaurant && (
              <div
                className="card"
                style={{
                  padding: "16px 22px",
                  backgroundColor: "var(--bg-soft)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--color-accent)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    Ordering From
                  </div>
                  <Link
                    to={`/restaurants/${cart.food_restaurant.slug}`}
                    style={{ fontFamily: "var(--font-serif)", fontSize: "1.2rem", fontWeight: 600 }}
                  >
                    {cart.food_restaurant.name}
                  </Link>
                </div>
                <span className="badge badge-beige">
                  {cart.food_restaurant.delivery_time_label}
                </span>
              </div>
            )}

            {activeTab === "product" && amountToFreeShip > 0 && (
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                <Truck size={18} />
                <span>
                  Add <strong>{formatMoney(amountToFreeShip)}</strong> more to unlock{" "}
                  <strong>free standard shipping</strong>.
                </span>
              </div>
            )}

            {items.map((item) => {
              const busy = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className="card"
                  style={{
                    padding: 18,
                    display: "flex",
                    gap: 18,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 16,
                      objectFit: "cover",
                      flexShrink: 0,
                    }}
                  />

                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontSize: "0.78rem", color: "var(--color-accent)", fontWeight: 600, marginBottom: 3 }}>
                      {item.category_label}
                    </div>
                    <h3 style={{ fontSize: "1.12rem", marginBottom: 4 }}>{item.name}</h3>
                    <div style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
                      {formatMoney(item.unit_price)} each
                      {item.item_type === "product" && (
                        <span style={{ marginLeft: 10, color: "var(--text-subtle)" }}>
                          ({item.stock} in stock)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="qty-stepper">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => handleQty(item, item.quantity - 1)}
                      disabled={busy}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="qty-val">{item.quantity}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => handleQty(item, item.quantity + 1)}
                      disabled={
                        busy ||
                        (item.item_type === "product" && item.quantity >= item.stock)
                      }
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div style={{ textAlign: "right", minWidth: 88 }}>
                    <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>
                      {formatMoney(item.line_total)}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      disabled={busy}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--status-error)",
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        marginTop: 6,
                      }}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>
              );
            })}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
              <Link
                to={activeTab === "product" ? "/shop" : "/restaurants"}
                className="btn btn-ghost btn-sm"
              >
                Continue {activeTab === "product" ? "Shopping" : "Browsing Menus"}
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: "var(--status-error)" }}
                onClick={() => handleClear(activeTab === "product" ? "product" : "food")}
              >
                Clear {activeTab === "product" ? "Shopping Bag" : "Food Bag"}
              </button>
            </div>
          </div>

          {/* Summary Card */}
          <aside className="card" style={{ padding: 28, position: "sticky", top: 98 }}>
            <h3 style={{ fontSize: "1.4rem", marginBottom: 20 }}>
              {activeTab === "product" ? "Shopping Summary" : "Food Order Summary"}
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)" }}>
                <span>Subtotal</span>
                <span style={{ fontWeight: 600, color: "var(--color-dark)" }}>
                  {formatMoney(subtotal)}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)" }}>
                <span>{activeTab === "product" ? "Shipping" : "Delivery Fee"}</span>
                <span style={{ fontWeight: 600, color: Number(deliveryFee) === 0 ? "var(--status-success)" : "var(--color-dark)" }}>
                  {Number(deliveryFee) === 0 ? "Free" : formatMoney(deliveryFee)}
                </span>
              </div>
              <div
                style={{
                  borderTop: "1px solid var(--border-soft)",
                  paddingTop: 14,
                  marginTop: 4,
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "1.2rem",
                  fontWeight: 700,
                }}
              >
                <span>Total</span>
                <span>{formatMoney(total)}</span>
              </div>
            </div>

            {!minOrderMet && cart.food_restaurant && (
              <div className="alert alert-warning" style={{ fontSize: "0.84rem" }}>
                Minimum order for {cart.food_restaurant.name} is{" "}
                <strong>{formatMoney(cart.food_restaurant.min_order)}</strong>. Add{" "}
                {formatMoney(Number(cart.food_restaurant.min_order) - Number(subtotal))} more to
                proceed.
              </div>
            )}

            <div
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                backgroundColor: "var(--bg-soft)",
                fontSize: "0.84rem",
                color: "var(--text-muted)",
                marginBottom: 20,
              }}
            >
              Payment Method: <strong style={{ color: "var(--color-dark)" }}>Cash on Delivery</strong>{" "}
              (Apply promo codes on the next step.)
            </div>

            {minOrderMet ? (
              <Link
                to={`/checkout?type=${activeTab}`}
                className="btn btn-primary btn-lg"
                style={{ width: "100%" }}
              >
                Proceed to Checkout <ArrowRight size={17} />
              </Link>
            ) : (
              <button type="button" className="btn btn-primary btn-lg" style={{ width: "100%" }} disabled>
                Add More Items to Continue
              </button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
