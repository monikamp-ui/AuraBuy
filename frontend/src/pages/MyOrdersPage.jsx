import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ShoppingBag, UtensilsCrossed } from "lucide-react";
import OrderStatusTracker, {
  getStatusBadgeClass,
} from "../components/OrderStatusTracker";
import { EmptyState, LoadingState } from "../components/LoadingState";
import { useToast } from "../context/ToastContext";
import { api, buildQuery, formatMoney } from "../services/api";

export default function MyOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [cancellingId, setCancellingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = buildQuery({ order_type: typeFilter });
      const data = await api.get(`/orders/${qs}`);
      setOrders(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(err.message || "Could not load your orders.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancel = async (order) => {
    if (!window.confirm(`Cancel order ${order.order_number}?`)) return;
    setCancellingId(order.id);
    try {
      await api.post(`/orders/${order.id}/cancel/`, {});
      showToast(`Order ${order.order_number} cancelled.`, "info");
      await loadOrders();
    } catch (err) {
      showToast(err.message || "Could not cancel order.", "error");
    } finally {
      setCancellingId(null);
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
          <span className="section-eyebrow">Order History &amp; Live Status</span>
          <h1 className="section-title">My Orders</h1>
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`pill-btn ${typeFilter === "all" ? "active" : ""}`}
            onClick={() => setTypeFilter("all")}
          >
            All Orders
          </button>
          <button
            type="button"
            className={`pill-btn ${typeFilter === "product" ? "active" : ""}`}
            onClick={() => setTypeFilter("product")}
          >
            Shopping
          </button>
          <button
            type="button"
            className={`pill-btn ${typeFilter === "food" ? "active" : ""}`}
            onClick={() => setTypeFilter("food")}
          >
            Food Delivery
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingState message="Loading your orders..." />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package size={28} />}
          title="No orders yet"
          description="Once you place a shopping or restaurant food order, you can track every step right here."
          action={
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/shop" className="btn btn-primary">
                <ShoppingBag size={16} /> Explore Shop
              </Link>
              <Link to="/restaurants" className="btn btn-accent">
                <UtensilsCrossed size={16} /> Order Food
              </Link>
            </div>
          }
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {orders.map((order) => (
            <article key={order.id} className="card" style={{ padding: 28 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 16,
                  flexWrap: "wrap",
                  paddingBottom: 16,
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
                    <h3 style={{ fontSize: "1.3rem" }}>{order.order_number}</h3>
                    <span className={`badge ${order.order_type === "food" ? "badge-accent" : "badge-dark"}`}>
                      {order.order_type === "food" ? "Food Delivery" : "Shopping"}
                    </span>
                    <span className={`badge ${getStatusBadgeClass(order.status)}`}>
                      {order.status_display}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                    Placed on {new Date(order.created_at).toLocaleString()} ·{" "}
                    {order.restaurant_name ? `From ${order.restaurant_name} · ` : ""}
                    Pay on Delivery
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>Total Amount</div>
                  <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--color-dark)" }}>
                    {formatMoney(order.total_amount)}
                  </div>
                </div>
              </div>

              <OrderStatusTracker status={order.status} orderType={order.order_type} />

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                  gap: 12,
                  marginTop: 22,
                }}
              >
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: 10,
                      borderRadius: 14,
                      backgroundColor: "var(--bg-soft)",
                    }}
                  >
                    <img
                      src={item.item_image}
                      alt={item.item_name}
                      style={{ width: 54, height: 54, borderRadius: 10, objectFit: "cover" }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.88rem",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.item_name}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        {item.quantity} × {formatMoney(item.unit_price)} ={" "}
                        <strong>{formatMoney(item.line_total)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: 18,
                  paddingTop: 14,
                  borderTop: "1px solid var(--border-soft)",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                  Deliver to: <strong style={{ color: "var(--color-dark)" }}>{order.full_name}</strong>,{" "}
                  {order.street_address}, {order.city}, {order.state} {order.postal_code}
                </div>

                {["pending", "confirmed"].includes(order.status) && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleCancel(order)}
                    disabled={cancellingId === order.id}
                  >
                    {cancellingId === order.id ? "Cancelling..." : "Cancel Order"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
