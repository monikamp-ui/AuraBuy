import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  DollarSign,
  Edit3,
  FolderKanban,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { getStatusBadgeClass } from "../components/OrderStatusTracker";
import { LoadingState } from "../components/LoadingState";
import { useToast } from "../context/ToastContext";
import { api, formatMoney } from "../services/api";

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "products", label: "Products & Stock", icon: ShoppingBag },
  { id: "categories", label: "Categories", icon: FolderKanban },
  { id: "restaurants", label: "Restaurants", icon: Store },
  { id: "menus", label: "Restaurant Menus", icon: UtensilsCrossed },
  { id: "orders", label: "Orders", icon: Package },
  { id: "users", label: "Users", icon: Users },
];

const EMPTY_PRODUCT = {
  category: "",
  name: "",
  brand: "AuraBuy Select",
  sku: "",
  short_description: "",
  description: "",
  price: "",
  compare_at_price: "",
  stock: 20,
  image_url: "",
  is_featured: false,
  is_bestseller: false,
  is_active: true,
};

const EMPTY_CATEGORY = {
  name: "",
  description: "",
  image_url: "",
  display_order: 0,
};

const EMPTY_RESTAURANT = {
  name: "",
  cuisine_type: "Italian",
  description: "",
  image_url: "",
  delivery_time_min: 25,
  delivery_time_max: 40,
  delivery_fee: "2.99",
  min_order: "12.00",
  address: "",
  city: "Austin",
  opening_hours: "11:00 AM - 10:30 PM",
  is_featured: false,
  is_open: true,
};

const EMPTY_MENU = {
  restaurant: "",
  name: "",
  category: "Mains",
  description: "",
  price: "",
  image_url: "",
  is_available: true,
  is_veg: false,
  is_popular: false,
  prep_time: 15,
};

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);

  const [selectedRestaurantFilter, setSelectedRestaurantFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // Modal state: { type: 'product'|'category'|'restaurant'|'menu', mode: 'create'|'edit', data }
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [st, prods, cats, rests, menus, ords, usrs] = await Promise.all([
        api.get("/admin-dashboard/stats/"),
        api.get("/products/?include_inactive=true&sort=newest"),
        api.get("/categories/"),
        api.get("/restaurants/"),
        api.get("/menu-items/"),
        api.get("/orders/all/"),
        api.get("/auth/users/"),
      ]);
      setStats(st);
      setProducts(prods.results || prods || []);
      setCategories(Array.isArray(cats) ? cats : cats.results || []);
      setRestaurants(Array.isArray(rests) ? rests : rests.results || []);
      setMenuItems(Array.isArray(menus) ? menus : menus.results || []);
      setOrders(Array.isArray(ords) ? ords : ords.results || []);
      setUsers(Array.isArray(usrs) ? usrs : usrs.results || []);
    } catch (err) {
      showToast(err.message || "Failed to load admin dashboard data.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDelete = async (endpoint, label) => {
    if (!window.confirm(`Delete this ${label}? This cannot be undone.`)) return;
    try {
      await api.delete(endpoint);
      showToast(`${label} deleted.`, "info");
      loadAll();
    } catch (err) {
      showToast(err.message || `Could not delete ${label}.`, "error");
    }
  };

  const handleQuickStock = async (product, delta) => {
    const nextStock = Math.max(0, Number(product.stock) + delta);
    try {
      await api.patch(`/products/${product.id}/`, { stock: nextStock });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
      );
      showToast(`Stock for "${product.name}" set to ${nextStock}.`, "success");
    } catch (err) {
      showToast(err.message || "Stock update failed.", "error");
    }
  };

  const handleOrderStatus = async (orderId, nextStatus) => {
    try {
      const updated = await api.patch(`/orders/${orderId}/status/`, { status: nextStatus });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      api.get("/admin-dashboard/stats/").then(setStats).catch(() => {});
      showToast(`Order ${updated.order_number} updated to ${updated.status_display}.`, "success");
    } catch (err) {
      showToast(err.message || "Failed to update order status.", "error");
    }
  };

  const handleModalSave = async (e) => {
    e.preventDefault();
    if (!modal) return;
    setSaving(true);
    try {
      const { type, mode, data } = modal;
      if (type === "product") {
        const payload = {
          ...data,
          category: Number(data.category),
          price: Number(data.price),
          compare_at_price: data.compare_at_price === "" ? null : Number(data.compare_at_price),
          stock: Number(data.stock),
        };
        if (mode === "create") await api.post("/products/", payload);
        else await api.patch(`/products/${data.id}/`, payload);
      } else if (type === "category") {
        const payload = { ...data, display_order: Number(data.display_order || 0) };
        if (mode === "create") await api.post("/categories/", payload);
        else await api.patch(`/categories/${data.id}/`, payload);
      } else if (type === "restaurant") {
        const payload = {
          ...data,
          delivery_time_min: Number(data.delivery_time_min),
          delivery_time_max: Number(data.delivery_time_max),
          delivery_fee: Number(data.delivery_fee),
          min_order: Number(data.min_order),
        };
        if (mode === "create") await api.post("/restaurants/", payload);
        else await api.patch(`/restaurants/${data.id}/`, payload);
      } else if (type === "menu") {
        const payload = {
          ...data,
          restaurant: Number(data.restaurant),
          price: Number(data.price),
          prep_time: Number(data.prep_time || 15),
        };
        if (mode === "create") await api.post("/menu-items/", payload);
        else await api.patch(`/menu-items/${data.id}/`, payload);
      }
      showToast(`${type.charAt(0).toUpperCase() + type.slice(1)} saved!`, "success");
      setModal(null);
      await loadAll();
    } catch (err) {
      showToast(err.message || "Failed to save changes.", "error");
    } finally {
      setSaving(false);
    }
  };

  const filteredMenus =
    selectedRestaurantFilter === "all"
      ? menuItems
      : menuItems.filter((m) => String(m.restaurant) === String(selectedRestaurantFilter));

  const filteredOrders =
    orderStatusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  const totalRev = Number(stats?.total_revenue || 0);
  const prodRevPct =
    totalRev > 0 ? Math.round((Number(stats?.product_revenue || 0) / totalRev) * 100) : 0;
  const foodRevPct = totalRev > 0 ? 100 - prodRevPct : 0;

  return (
    <div className="container page-shell fade-in">
      <div
        className="card"
        style={{
          padding: "30px 34px",
          backgroundColor: "var(--color-dark)",
          color: "#FFF1E6",
          border: "none",
          marginBottom: 24,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <span className="section-eyebrow" style={{ color: "#E8CFC0" }}>
            AuraBuy Management Studio
          </span>
          <h1 className="section-title" style={{ color: "#FFF1E6" }}>
            Admin Dashboard
          </h1>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() =>
              setModal({
                type: "product",
                mode: "create",
                data: { ...EMPTY_PRODUCT, category: categories[0]?.id || "" },
              })
            }
          >
            <Plus size={15} /> Add Product
          </button>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={() =>
              setModal({ type: "restaurant", mode: "create", data: { ...EMPTY_RESTAURANT } })
            }
          >
            <Plus size={15} /> Add Restaurant
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="filter-pills" style={{ marginBottom: 26 }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`pill-btn ${activeTab === t.id ? "active" : ""}`}
              onClick={() => setActiveTab(t.id)}
              style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {loading && !stats ? (
        <LoadingState message="Loading studio analytics..." />
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === "overview" && stats && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div className="grid-4">
                {[
                  { label: "Total Revenue", value: formatMoney(stats.total_revenue), icon: DollarSign, note: "Excludes cancelled" },
                  { label: "Total Orders", value: stats.total_orders, icon: Package, note: `${stats.product_orders_count} shop · ${stats.food_orders_count} food` },
                  { label: "Products Listed", value: stats.total_products, icon: ShoppingBag, note: `${stats.low_stock_products?.length || 0} low stock` },
                  { label: "Restaurants & Users", value: `${stats.total_restaurants} / ${stats.total_users}`, icon: Store, note: `${stats.total_menu_items} menu dishes` },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="card" style={{ padding: 24 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                        <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)" }}>
                          {kpi.label}
                        </span>
                        <div style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: "var(--bg-soft)", display: "grid", placeItems: "center" }}>
                          <Icon size={18} color="var(--color-accent)" />
                        </div>
                      </div>
                      <div style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700, lineHeight: 1.1 }}>
                        {kpi.value}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-subtle)", marginTop: 6 }}>
                        {kpi.note}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid-2">
                <div className="card" style={{ padding: 26 }}>
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 18 }}>Sales Split (Shop vs Food)</h3>
                  <div style={{ marginBottom: 18 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: 6 }}>
                      <span>Shopping ({prodRevPct}%)</span>
                      <strong>{formatMoney(stats.product_revenue)}</strong>
                    </div>
                    <div style={{ height: 12, borderRadius: 999, backgroundColor: "var(--bg-soft)", overflow: "hidden" }}>
                      <div style={{ width: `${prodRevPct}%`, height: "100%", backgroundColor: "var(--color-dark)", borderRadius: 999 }} />
                    </div>
                  </div>
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: 6 }}>
                      <span>Food Delivery ({foodRevPct}%)</span>
                      <strong>{formatMoney(stats.food_revenue)}</strong>
                    </div>
                    <div style={{ height: 12, borderRadius: 999, backgroundColor: "var(--bg-soft)", overflow: "hidden" }}>
                      <div style={{ width: `${foodRevPct}%`, height: "100%", backgroundColor: "var(--color-accent)", borderRadius: 999 }} />
                    </div>
                  </div>
                  <h4 style={{ fontSize: "1rem", marginBottom: 12 }}>Orders by Status</h4>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {["pending", "confirmed", "preparing", "shipped", "delivered", "cancelled"].map(
                      (st) => (
                        <span key={st} className={`badge ${getStatusBadgeClass(st)}`}>
                          {st.charAt(0).toUpperCase() + st.slice(1)}: {stats.orders_by_status?.[st] || 0}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <div className="card" style={{ padding: 26 }}>
                  <h3 style={{ fontSize: "1.3rem", marginBottom: 16 }}>Low Stock Watchlist</h3>
                  {!stats.low_stock_products?.length ? (
                    <p style={{ color: "var(--text-muted)" }}>All products are comfortably stocked.</p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {stats.low_stock_products.map((p) => (
                        <div
                          key={p.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "10px 14px",
                            borderRadius: 12,
                            backgroundColor: "var(--bg-soft)",
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{p.name}</div>
                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                              {p.category__name}
                            </div>
                          </div>
                          <span className={`badge ${p.stock === 0 ? "badge-error" : "badge-warning"}`}>
                            {p.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="card" style={{ padding: 26 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h3 style={{ fontSize: "1.3rem" }}>Recent Orders</h3>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveTab("orders")}>
                    Manage All Orders
                  </button>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Type</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent_orders?.map((o) => (
                        <tr key={o.id}>
                          <td><strong>{o.order_number}</strong></td>
                          <td>{o.full_name}</td>
                          <td>
                            <span className={`badge ${o.order_type === "food" ? "badge-accent" : "badge-dark"}`}>
                              {o.order_type === "food" ? "Food" : "Shop"}
                            </span>
                          </td>
                          <td><strong>{formatMoney(o.total_amount)}</strong></td>
                          <td>
                            <span className={`badge ${getStatusBadgeClass(o.status)}`}>
                              {o.status_display}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS & STOCK */}
          {activeTab === "products" && (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
                <h2 style={{ fontSize: "1.5rem" }}>Products &amp; Inventory ({products.length})</h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    setModal({
                      type: "product",
                      mode: "create",
                      data: { ...EMPTY_PRODUCT, category: categories[0]?.id || "" },
                    })
                  }
                >
                  <Plus size={15} /> New Product
                </button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock Control</th>
                      <th>Sold</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <img src={p.image_url} alt={p.name} style={{ width: 46, height: 46, borderRadius: 10, objectFit: "cover" }} />
                            <div>
                              <div style={{ fontWeight: 600 }}>{p.name}</div>
                              <div style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>{p.brand}</div>
                            </div>
                          </div>
                        </td>
                        <td>{p.category_name}</td>
                        <td><strong>{formatMoney(p.price)}</strong></td>
                        <td>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                            <button type="button" className="qty-btn" onClick={() => handleQuickStock(p, -1)}>-</button>
                            <span style={{ fontWeight: 700, minWidth: 28, textAlign: "center" }}>{p.stock}</span>
                            <button type="button" className="qty-btn" onClick={() => handleQuickStock(p, 1)}>+</button>
                          </div>
                        </td>
                        <td>{p.sales_count}</td>
                        <td>
                          <span className={`badge ${p.is_active ? "badge-success" : "badge-error"}`}>
                            {p.is_active ? "Active" : "Hidden"}
                          </span>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={async () => {
                              try {
                                const detail = await api.get(`/products/${p.id}/`);
                                setModal({
                                  type: "product",
                                  mode: "edit",
                                  data: {
                                    ...detail,
                                    compare_at_price: detail.compare_at_price || "",
                                  },
                                });
                              } catch (err) {
                                showToast(err.message || "Could not load product details.", "error");
                              }
                            }}
                            aria-label="Edit product"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            style={{ color: "var(--status-error)" }}
                            onClick={() => handleDelete(`/products/${p.id}/`, "product")}
                            aria-label="Delete product"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {activeTab === "categories" && (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h2 style={{ fontSize: "1.5rem" }}>Product Categories ({categories.length})</h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setModal({ type: "category", mode: "create", data: { ...EMPTY_CATEGORY } })}
                >
                  <Plus size={15} /> New Category
                </button>
              </div>
              <div className="grid-3">
                {categories.map((cat) => (
                  <div key={cat.id} className="card" style={{ overflow: "hidden" }}>
                    {cat.image_url && (
                      <img src={cat.image_url} alt={cat.name} style={{ width: "100%", height: 140, objectFit: "cover" }} />
                    )}
                    <div style={{ padding: 18 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <h3 style={{ fontSize: "1.2rem" }}>{cat.name}</h3>
                        <span className="badge badge-beige">{cat.product_count} items</span>
                      </div>
                      <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: 14 }}>
                        {cat.description}
                      </p>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => setModal({ type: "category", mode: "edit", data: { ...cat } })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(`/categories/${cat.id}/`, "category")}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* RESTAURANTS */}
          {activeTab === "restaurants" && (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h2 style={{ fontSize: "1.5rem" }}>Restaurants ({restaurants.length})</h2>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => setModal({ type: "restaurant", mode: "create", data: { ...EMPTY_RESTAURANT } })}
                >
                  <Plus size={15} /> New Restaurant
                </button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Restaurant</th>
                      <th>Cuisine</th>
                      <th>Delivery</th>
                      <th>Fee / Min</th>
                      <th>Rating</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {restaurants.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <img src={r.image_url} alt={r.name} style={{ width: 52, height: 42, borderRadius: 10, objectFit: "cover" }} />
                            <div>
                              <div style={{ fontWeight: 600 }}>{r.name}</div>
                              <div style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>{r.menu_count} dishes</div>
                            </div>
                          </div>
                        </td>
                        <td><span className="badge badge-beige">{r.cuisine_type}</span></td>
                        <td>{r.delivery_time_label}</td>
                        <td>{formatMoney(r.delivery_fee)} / {formatMoney(r.min_order)}</td>
                        <td>{Number(r.rating).toFixed(1)}★</td>
                        <td>
                          <span className={`badge ${r.is_open ? "badge-success" : "badge-error"}`}>
                            {r.is_open ? "Open" : "Closed"}
                          </span>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => setModal({ type: "restaurant", mode: "edit", data: { ...r } })}
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            style={{ color: "var(--status-error)" }}
                            onClick={() => handleDelete(`/restaurants/${r.id}/`, "restaurant")}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RESTAURANT MENUS */}
          {activeTab === "menus" && (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                  <h2 style={{ fontSize: "1.5rem" }}>Menu Items ({filteredMenus.length})</h2>
                  <select
                    className="form-select"
                    style={{ width: "auto", padding: "8px 14px" }}
                    value={selectedRestaurantFilter}
                    onChange={(e) => setSelectedRestaurantFilter(e.target.value)}
                  >
                    <option value="all">All Restaurants</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() =>
                    setModal({
                      type: "menu",
                      mode: "create",
                      data: {
                        ...EMPTY_MENU,
                        restaurant:
                          selectedRestaurantFilter !== "all"
                            ? selectedRestaurantFilter
                            : restaurants[0]?.id || "",
                      },
                    })
                  }
                >
                  <Plus size={15} /> Add Dish
                </button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Dish</th>
                      <th>Restaurant</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMenus.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <img src={m.image_url} alt={m.name} style={{ width: 44, height: 44, borderRadius: 10, objectFit: "cover" }} />
                            <strong>{m.name}</strong>
                          </div>
                        </td>
                        <td>{m.restaurant_name}</td>
                        <td>{m.category}</td>
                        <td><strong>{formatMoney(m.price)}</strong></td>
                        <td>
                          <span className={`badge ${m.is_veg ? "badge-success" : "badge-beige"}`}>
                            {m.is_veg ? "Veg" : "Non-Veg"}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${m.is_available ? "badge-success" : "badge-error"}`}>
                            {m.is_available ? "Available" : "Unavailable"}
                          </span>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => setModal({ type: "menu", mode: "edit", data: { ...m } })}
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            style={{ color: "var(--status-error)" }}
                            onClick={() => handleDelete(`/menu-items/${m.id}/`, "menu item")}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {activeTab === "orders" && (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
                <h2 style={{ fontSize: "1.5rem" }}>Customer Orders ({filteredOrders.length})</h2>
                <select
                  className="form-select"
                  style={{ width: "auto", padding: "8px 14px" }}
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="preparing">Preparing / Processing</option>
                  <option value="shipped">Shipped / Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Type &amp; Items</th>
                      <th>Total</th>
                      <th>Date</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td><strong>{o.order_number}</strong></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{o.full_name}</div>
                          <div style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>{o.phone}</div>
                        </td>
                        <td>
                          <span className={`badge ${o.order_type === "food" ? "badge-accent" : "badge-dark"}`} style={{ marginBottom: 4 }}>
                            {o.order_type === "food" ? `Food · ${o.restaurant_name || ""}` : "Shopping"}
                          </span>
                          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                            {o.items?.length || 0} line item(s)
                          </div>
                        </td>
                        <td><strong>{formatMoney(o.total_amount)}</strong></td>
                        <td style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                          {new Date(o.created_at).toLocaleDateString()}
                        </td>
                        <td>
                          <select
                            className="form-select"
                            style={{ padding: "7px 12px", minWidth: 185 }}
                            value={o.status}
                            onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="preparing">
                              {o.order_type === "food" ? "Preparing" : "Processing"}
                            </option>
                            <option value="shipped">
                              {o.order_type === "food" ? "Out for Delivery" : "Shipped"}
                            </option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* USERS */}
          {activeTab === "users" && (
            <div className="card" style={{ padding: 24 }}>
              <h2 style={{ fontSize: "1.5rem", marginBottom: 18 }}>Registered Users ({users.length})</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Orders</th>
                      <th>Total Spent</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td><strong>{u.display_name}</strong></td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`badge ${u.is_admin ? "badge-accent" : "badge-beige"}`}>
                            {u.is_admin ? "Admin" : "Customer"}
                          </span>
                        </td>
                        <td>{u.order_count}</td>
                        <td><strong>{formatMoney(u.total_spent)}</strong></td>
                        <td style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* CREATE / EDIT MODAL */}
      {modal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3 style={{ fontSize: "1.5rem" }}>
                {modal.mode === "create" ? "Add" : "Edit"}{" "}
                {modal.type.charAt(0).toUpperCase() + modal.type.slice(1)}
              </h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModal(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleModalSave}>
              {modal.type === "product" && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Product Name *</label>
                      <input
                        className="form-input"
                        value={modal.data.name}
                        onChange={(e) => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category *</label>
                      <select
                        className="form-select"
                        value={modal.data.category}
                        onChange={(e) => setModal({ ...modal, data: { ...modal.data, category: e.target.value } })}
                        required
                      >
                        <option value="">Select category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">Price ($) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-input"
                        value={modal.data.price}
                        onChange={(e) => setModal({ ...modal, data: { ...modal.data, price: e.target.value } })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Original Price</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-input"
                        value={modal.data.compare_at_price}
                        onChange={(e) => setModal({ ...modal, data: { ...modal.data, compare_at_price: e.target.value } })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Stock *</label>
                      <input
                        type="number"
                        min="0"
                        className="form-input"
                        value={modal.data.stock}
                        onChange={(e) => setModal({ ...modal, data: { ...modal.data, stock: e.target.value } })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Brand</label>
                      <input
                        className="form-input"
                        value={modal.data.brand || ""}
                        onChange={(e) => setModal({ ...modal, data: { ...modal.data, brand: e.target.value } })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">SKU</label>
                      <input
                        className="form-input"
                        value={modal.data.sku || ""}
                        onChange={(e) => setModal({ ...modal, data: { ...modal.data, sku: e.target.value } })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Image URL *</label>
                    <input
                      type="url"
                      className="form-input"
                      placeholder="https://images.unsplash.com/..."
                      value={modal.data.image_url}
                      onChange={(e) => setModal({ ...modal, data: { ...modal.data, image_url: e.target.value } })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Short Description</label>
                    <input
                      className="form-input"
                      value={modal.data.short_description || ""}
                      onChange={(e) => setModal({ ...modal, data: { ...modal.data, short_description: e.target.value } })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Full Description *</label>
                    <textarea
                      rows={3}
                      className="form-textarea"
                      value={modal.data.description || ""}
                      onChange={(e) => setModal({ ...modal, data: { ...modal.data, description: e.target.value } })}
                      required
                    />
                  </div>
                  <div style={{ display: "flex", gap: 20, marginBottom: 22, flexWrap: "wrap" }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_featured} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_featured: e.target.checked } })} />
                      Featured
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_bestseller} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_bestseller: e.target.checked } })} />
                      Bestseller
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_active} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_active: e.target.checked } })} />
                      Active in Store
                    </label>
                  </div>
                </>
              )}

              {modal.type === "category" && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Category Name *</label>
                      <input className="form-input" value={modal.data.name} onChange={(e) => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Display Order</label>
                      <input type="number" min="0" className="form-input" value={modal.data.display_order} onChange={(e) => setModal({ ...modal, data: { ...modal.data, display_order: e.target.value } })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Image URL</label>
                    <input type="url" className="form-input" value={modal.data.image_url || ""} onChange={(e) => setModal({ ...modal, data: { ...modal.data, image_url: e.target.value } })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea rows={3} className="form-textarea" value={modal.data.description || ""} onChange={(e) => setModal({ ...modal, data: { ...modal.data, description: e.target.value } })} />
                  </div>
                </>
              )}

              {modal.type === "restaurant" && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Restaurant Name *</label>
                      <input className="form-input" value={modal.data.name} onChange={(e) => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Cuisine Type *</label>
                      <input className="form-input" value={modal.data.cuisine_type} onChange={(e) => setModal({ ...modal, data: { ...modal.data, cuisine_type: e.target.value } })} required />
                    </div>
                  </div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">Min Time (min)</label>
                      <input type="number" className="form-input" value={modal.data.delivery_time_min} onChange={(e) => setModal({ ...modal, data: { ...modal.data, delivery_time_min: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Max Time (min)</label>
                      <input type="number" className="form-input" value={modal.data.delivery_time_max} onChange={(e) => setModal({ ...modal, data: { ...modal.data, delivery_time_max: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Delivery Fee ($)</label>
                      <input type="number" step="0.01" className="form-input" value={modal.data.delivery_fee} onChange={(e) => setModal({ ...modal, data: { ...modal.data, delivery_fee: e.target.value } })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Minimum Order ($)</label>
                      <input type="number" step="0.01" className="form-input" value={modal.data.min_order} onChange={(e) => setModal({ ...modal, data: { ...modal.data, min_order: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-input" value={modal.data.city || ""} onChange={(e) => setModal({ ...modal, data: { ...modal.data, city: e.target.value } })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Image URL *</label>
                    <input type="url" className="form-input" value={modal.data.image_url} onChange={(e) => setModal({ ...modal, data: { ...modal.data, image_url: e.target.value } })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description *</label>
                    <textarea rows={3} className="form-textarea" value={modal.data.description} onChange={(e) => setModal({ ...modal, data: { ...modal.data, description: e.target.value } })} required />
                  </div>
                  <div style={{ display: "flex", gap: 20, marginBottom: 22 }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_open} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_open: e.target.checked } })} />
                      Open for Orders
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_featured} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_featured: e.target.checked } })} />
                      Featured on Home
                    </label>
                  </div>
                </>
              )}

              {modal.type === "menu" && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Restaurant *</label>
                      <select className="form-select" value={modal.data.restaurant} onChange={(e) => setModal({ ...modal, data: { ...modal.data, restaurant: e.target.value } })} required>
                        <option value="">Select restaurant</option>
                        {restaurants.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Dish Name *</label>
                      <input className="form-input" value={modal.data.name} onChange={(e) => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })} required />
                    </div>
                  </div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">Menu Category</label>
                      <input className="form-input" value={modal.data.category} onChange={(e) => setModal({ ...modal, data: { ...modal.data, category: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Price ($) *</label>
                      <input type="number" step="0.01" min="0" className="form-input" value={modal.data.price} onChange={(e) => setModal({ ...modal, data: { ...modal.data, price: e.target.value } })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Prep Time (min)</label>
                      <input type="number" min="1" className="form-input" value={modal.data.prep_time} onChange={(e) => setModal({ ...modal, data: { ...modal.data, prep_time: e.target.value } })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Image URL *</label>
                    <input type="url" className="form-input" value={modal.data.image_url} onChange={(e) => setModal({ ...modal, data: { ...modal.data, image_url: e.target.value } })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea rows={2} className="form-textarea" value={modal.data.description || ""} onChange={(e) => setModal({ ...modal, data: { ...modal.data, description: e.target.value } })} />
                  </div>
                  <div style={{ display: "flex", gap: 20, marginBottom: 22 }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_available} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_available: e.target.checked } })} />
                      Available
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_veg} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_veg: e.target.checked } })} />
                      Vegetarian
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.9rem" }}>
                      <input type="checkbox" checked={modal.data.is_popular} onChange={(e) => setModal({ ...modal, data: { ...modal.data, is_popular: e.target.checked } })} />
                      Popular Dish
                    </label>
                  </div>
                </>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
