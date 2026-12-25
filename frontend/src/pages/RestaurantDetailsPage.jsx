import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bike,
  Clock,
  Leaf,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { EmptyState, LoadingState } from "../components/LoadingState";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api, formatMoney } from "../services/api";

export default function RestaurantDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cart, addMenuItem, updateItemQuantity } = useCart();
  const { showToast } = useToast();

  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [replacePrompt, setReplacePrompt] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await api.get(`/restaurants/${slug}/`);
        if (active) setRestaurant(data);
      } catch (err) {
        if (active) setError(err.message || "Restaurant not found.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const categories = useMemo(() => {
    if (!restaurant?.menu_items) return ["All"];
    const unique = Array.from(new Set(restaurant.menu_items.map((m) => m.category)));
    return ["All", ...unique];
  }, [restaurant]);

  const filteredMenu = useMemo(() => {
    if (!restaurant?.menu_items) return [];
    return restaurant.menu_items.filter((item) => {
      if (vegOnly && !item.is_veg) return false;
      if (activeCategory !== "All" && item.category !== activeCategory) return false;
      return true;
    });
  }, [restaurant, vegOnly, activeCategory]);

  const getCartItemForMenu = (menuItemId) =>
    cart.food_items?.find((ci) => ci.menu_item === menuItemId);

  const handleAdd = async (item, replaceRestaurant = false) => {
    if (!isAuthenticated) {
      showToast("Please sign in to start a food order.", "info");
      navigate("/login", { state: { from: `/restaurants/${slug}` } });
      return;
    }

    setBusyId(item.id);
    try {
      await addMenuItem(item.id, 1, replaceRestaurant);
      setReplacePrompt(null);
      showToast(`Added "${item.name}" to your food bag.`, "success");
    } catch (err) {
      if (err.status === 409 && err.data?.code === "different_restaurant") {
        setReplacePrompt({
          item,
          message: err.data.detail,
        });
      } else {
        showToast(err.message || "Could not add dish to cart.", "error");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleQty = async (cartItem, nextQty) => {
    setBusyId(cartItem.menu_item);
    try {
      await updateItemQuantity(cartItem.id, nextQty);
    } catch (err) {
      showToast(err.message || "Could not update quantity.", "error");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Opening menu..." />
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="container page-shell">
        <EmptyState
          icon={<UtensilsCrossed size={28} />}
          title="Restaurant not found"
          description={error || "This restaurant might no longer be listed."}
          action={
            <Link to="/restaurants" className="btn btn-primary">
              Browse Restaurants
            </Link>
          }
        />
      </div>
    );
  }

  const sameRestaurantInCart = cart.food_restaurant?.id === restaurant.id;

  return (
    <div className="container page-shell fade-in">
      <Link
        to="/restaurants"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          fontWeight: 600,
          fontSize: "0.9rem",
          marginBottom: 20,
        }}
      >
        <ArrowLeft size={16} /> All Restaurants
      </Link>

      {/* Hero Banner */}
      <div
        className="card"
        style={{ overflow: "hidden", marginBottom: 32, borderRadius: "var(--radius-xl)" }}
      >
        <div style={{ position: "relative", height: 270, backgroundColor: "var(--color-dark)" }}>
          <img
            src={restaurant.banner_url || restaurant.image_url}
            alt={restaurant.name}
            style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.88 }}
          />
          <div style={{ position: "absolute", top: 18, left: 18, display: "flex", gap: 8 }}>
            <span className="badge badge-dark">{restaurant.cuisine_type}</span>
            <span className={`badge ${restaurant.is_open ? "badge-success" : "badge-error"}`}>
              {restaurant.is_open ? "Open Now" : "Closed"}
            </span>
          </div>
        </div>

        <div style={{ padding: "28px 34px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, flexWrap: "wrap" }}>
            <div>
              <h1 style={{ fontSize: "clamp(1.9rem, 3vw, 2.5rem)", marginBottom: 10 }}>
                {restaurant.name}
              </h1>
              <p style={{ color: "var(--text-muted)", maxWidth: 680, marginBottom: 16 }}>
                {restaurant.description}
              </p>
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: "0.9rem", color: "var(--color-dark)" }}>
                <span className="restaurant-meta-item">
                  <Star size={16} fill="#B66A50" color="#B66A50" />
                  <strong>{Number(restaurant.rating || 0).toFixed(1)}</strong> ({restaurant.review_count} reviews)
                </span>
                <span className="restaurant-meta-item">
                  <Clock size={16} color="var(--color-accent)" />
                  {restaurant.delivery_time_label}
                </span>
                <span className="restaurant-meta-item">
                  <Bike size={16} color="var(--color-accent)" />
                  {formatMoney(restaurant.delivery_fee)} delivery · Min {formatMoney(restaurant.min_order)}
                </span>
                <span className="restaurant-meta-item">
                  <MapPin size={16} color="var(--color-accent)" />
                  {restaurant.address || restaurant.city}
                </span>
              </div>
            </div>

            {sameRestaurantInCart && cart.food_count > 0 && (
              <Link to="/cart?tab=food" className="btn btn-accent">
                <ShoppingBag size={17} />
                View Food Bag ({cart.food_count}) · {formatMoney(cart.food_subtotal)}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Menu Filters */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 24,
        }}
      >
        <div className="filter-pills">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill-btn ${activeCategory === cat ? "active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`pill-btn ${vegOnly ? "active" : ""}`}
          onClick={() => setVegOnly((v) => !v)}
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <Leaf size={15} /> Vegetarian Only
        </button>
      </div>

      {/* Menu Items Grid */}
      {filteredMenu.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed size={26} />}
          title="No dishes match this filter"
          description="Try switching menu categories or turning off the vegetarian filter."
        />
      ) : (
        <div className="grid-2">
          {filteredMenu.map((item) => {
            const existing = getCartItemForMenu(item.id);
            const busy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: 18,
                  display: "flex",
                  gap: 18,
                  alignItems: "stretch",
                  opacity: item.is_available ? 1 : 0.65,
                }}
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  style={{
                    width: 122,
                    height: 122,
                    borderRadius: 16,
                    objectFit: "cover",
                    flexShrink: 0,
                  }}
                  loading="lazy"
                />

                <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                    <span className={`badge ${item.is_veg ? "badge-success" : "badge-beige"}`} style={{ fontSize: "0.7rem", padding: "3px 9px" }}>
                      {item.is_veg ? "Veg" : "Non-Veg"}
                    </span>
                    {item.is_popular && (
                      <span className="badge badge-accent" style={{ fontSize: "0.7rem", padding: "3px 9px" }}>
                        Popular
                      </span>
                    )}
                    {!item.is_available && (
                      <span className="badge badge-error" style={{ fontSize: "0.7rem", padding: "3px 9px" }}>
                        Unavailable
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: "1.14rem", marginBottom: 4 }}>{item.name}</h3>
                  <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: 12, flex: 1 }}>
                    {item.description}
                  </p>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: "1.12rem", fontWeight: 700, color: "var(--color-dark)" }}>
                      {formatMoney(item.price)}
                    </span>

                    {!item.is_available || !restaurant.is_open ? (
                      <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--status-error)" }}>
                        {!restaurant.is_open ? "Closed" : "Sold Out"}
                      </span>
                    ) : existing ? (
                      <div className="qty-stepper">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => handleQty(existing, existing.quantity - 1)}
                          disabled={busy}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="qty-val">{existing.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => handleQty(existing, existing.quantity + 1)}
                          disabled={busy}
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAdd(item)}
                        disabled={busy}
                      >
                        <Plus size={14} /> {busy ? "Adding..." : "Add"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Restaurant Replacement Confirmation Modal */}
      {replacePrompt && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <h3 style={{ fontSize: "1.45rem", marginBottom: 10 }}>Start a new food bag?</h3>
            <p style={{ color: "var(--text-muted)", marginBottom: 24, lineHeight: 1.6 }}>
              {replacePrompt.message}
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setReplacePrompt(null)}
              >
                Keep Current Bag
              </button>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => handleAdd(replacePrompt.item, true)}
                disabled={busyId !== null}
              >
                Replace &amp; Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
