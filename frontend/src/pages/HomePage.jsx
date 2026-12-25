import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Copy,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import ProductCard from "../components/ProductCard";
import RestaurantCard from "../components/RestaurantCard";
import { LoadingState } from "../components/LoadingState";
import { useToast } from "../context/ToastContext";
import { api } from "../services/api";

export default function HomePage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [offers, setOffers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      setError("");
      try {
        const [cats, feat, best, rests, offs, revs] = await Promise.all([
          api.get("/categories/"),
          api.get("/products/?featured=true"),
          api.get("/products/?bestseller=true&sort=popular"),
          api.get("/restaurants/?featured=true"),
          api.get("/offers/"),
          api.get("/reviews/featured/"),
        ]);
        if (!active) return;
        setCategories(Array.isArray(cats) ? cats : cats.results || []);
        setFeaturedProducts((feat.results || feat || []).slice(0, 4));
        setBestsellers((best.results || best || []).slice(0, 4));
        setRestaurants((Array.isArray(rests) ? rests : rests.results || []).slice(0, 3));
        setOffers(Array.isArray(offs) ? offs : offs.results || []);
        setReviews(Array.isArray(revs) ? revs : revs.results || []);
      } catch (err) {
        if (active) setError(err.message || "Unable to load homepage data.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Promo code "${code}" copied! Apply it at checkout.`, "success");
  };

  return (
    <div className="fade-in">
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-grid">
            <div>
              <div className="hero-pill">
                <Sparkles size={15} color="var(--color-accent)" />
                Curated Lifestyle &amp; Local Dining
              </div>

              <h1 className="hero-title">
                Everything You Love, <em>All in One Place.</em>
              </h1>

              <p className="hero-desc">
                Shop refined everyday essentials across fashion, tech, home, and beauty — or
                order freshly prepared dishes from your favorite neighborhood kitchens. One
                warm, effortless platform with simple Pay on Delivery.
              </p>

              <div className="hero-ctas">
                <Link to="/shop" className="btn btn-primary btn-lg">
                  <ShoppingBag size={18} />
                  Explore Products
                </Link>
                <Link to="/restaurants" className="btn btn-accent btn-lg">
                  <UtensilsCrossed size={18} />
                  Order Food
                </Link>
              </div>

              <div className="hero-stats">
                <div>
                  <div className="hero-stat-num">20+</div>
                  <div className="hero-stat-label">Curated Products</div>
                </div>
                <div>
                  <div className="hero-stat-num">6+</div>
                  <div className="hero-stat-label">Artisan Kitchens</div>
                </div>
                <div>
                  <div className="hero-stat-num">4.8★</div>
                  <div className="hero-stat-label">Verified Rating</div>
                </div>
                <div>
                  <div className="hero-stat-num">COD</div>
                  <div className="hero-stat-label">Pay on Delivery</div>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-floating-badge">
                <Truck size={15} color="#E8CFC0" />
                Free shipping over $75 · Fast local delivery
              </div>

              <Link to="/shop" className="hero-card hero-card-tall">
                <img
                  src="https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85"
                  alt="Curated lifestyle essentials"
                />
                <div className="hero-card-caption">
                  <div>
                    <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--color-accent)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Shop Edit
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1rem" }}>
                      Leather &amp; Living
                    </div>
                  </div>
                  <ArrowRight size={18} color="var(--color-dark)" />
                </div>
              </Link>

              <Link to="/restaurants" className="hero-card hero-card-offset">
                <img
                  src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=85"
                  alt="Fresh wood-fired restaurant meals"
                />
                <div className="hero-card-caption">
                  <div>
                    <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--color-accent)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Dining Now
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1rem" }}>
                      Fresh in 25 mins
                    </div>
                  </div>
                  <ArrowRight size={18} color="var(--color-dark)" />
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Dual Experience Showcase */}
      <section className="section-tight">
        <div className="container">
          <div className="dual-grid">
            <div className="dual-card dual-card-shop">
              <div className="dual-card-content">
                <span className="badge badge-accent" style={{ marginBottom: 16 }}>
                  AuraBuy Store
                </span>
                <h3 style={{ fontSize: "2rem", marginBottom: 12 }}>
                  Curated goods for modern living.
                </h3>
                <p style={{ color: "rgba(255,241,230,0.78)", fontSize: "0.95rem", marginBottom: 24 }}>
                  Electronics, warm neutral fashion, ceramics, skincare, and timeless accessories
                  shipped straight to your door.
                </p>
                <Link to="/shop" className="btn btn-soft">
                  Explore Products <ArrowRight size={16} />
                </Link>
              </div>
              <img
                src="https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=600&q=80"
                alt="Home ceramics"
                className="dual-card-img"
              />
            </div>

            <div className="dual-card dual-card-food">
              <div className="dual-card-content">
                <span className="badge badge-dark" style={{ marginBottom: 16 }}>
                  AuraBuy Dining
                </span>
                <h3 style={{ fontSize: "2rem", marginBottom: 12 }}>
                  Restaurant favorites, hot &amp; fresh.
                </h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginBottom: 24 }}>
                  From wood-fired Italian and saffron curries to ramen bowls and mezze platters —
                  order in seconds.
                </p>
                <Link to="/restaurants" className="btn btn-primary">
                  Order Food <ArrowRight size={16} />
                </Link>
              </div>
              <img
                src="https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80"
                alt="Artisan Indian dishes"
                className="dual-card-img"
              />
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="container">
          <div className="alert alert-error">{error}</div>
        </div>
      )}

      {loading ? (
        <LoadingState message="Curating AuraBuy collections..." />
      ) : (
        <>
          {/* Popular Categories */}
          <section className="section">
            <div className="container">
              <div className="section-header">
                <div>
                  <span className="section-eyebrow">Browse by Department</span>
                  <h2 className="section-title">Popular Categories</h2>
                </div>
                <Link to="/shop" className="btn btn-outline btn-sm">
                  View All <ArrowRight size={15} />
                </Link>
              </div>

              <div className="grid-5">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${cat.slug}`}
                    className="category-card"
                  >
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      className="category-card-img"
                      loading="lazy"
                    />
                    <div style={{ padding: "0 4px 4px" }}>
                      <div className="category-card-title">{cat.name}</div>
                      <div className="category-card-count">
                        {cat.product_count} {cat.product_count === 1 ? "item" : "items"}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* Featured Products */}
          <section className="section section-tinted">
            <div className="container">
              <div className="section-header">
                <div>
                  <span className="section-eyebrow">Editor's Picks</span>
                  <h2 className="section-title">Featured Products</h2>
                  <p className="section-subtitle">
                    Hand-selected standouts loved for their craft, durability, and warm design.
                  </p>
                </div>
                <Link to="/shop" className="btn btn-primary btn-sm">
                  Shop All Products <ArrowRight size={15} />
                </Link>
              </div>

              <div className="grid-4">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>

          {/* Special Offers */}
          {offers.length > 0 && (
            <section className="section">
              <div className="container">
                <div className="section-header">
                  <div>
                    <span className="section-eyebrow">
                      <Tag size={14} /> Exclusive Deals
                    </span>
                    <h2 className="section-title">Special Offers</h2>
                  </div>
                </div>

                <div className="grid-3">
                  {offers.map((offer) => (
                    <div key={offer.id} className="offer-card card-hover">
                      {offer.image_url && (
                        <img
                          src={offer.image_url}
                          alt={offer.title}
                          className="offer-img"
                          loading="lazy"
                        />
                      )}
                      <div className="offer-body">
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                          <span className="badge badge-accent">{offer.badge}</span>
                          <span style={{ fontWeight: 700, color: "var(--color-accent)", fontSize: "0.95rem" }}>
                            {offer.discount_percent}% OFF
                          </span>
                        </div>
                        <h3 style={{ fontSize: "1.35rem", marginBottom: 8 }}>{offer.title}</h3>
                        <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginBottom: 16 }}>
                          {offer.subtitle}
                        </p>

                        <button
                          type="button"
                          className="promo-chip"
                          onClick={() => copyCode(offer.promo_code)}
                          title="Click to copy code"
                        >
                          <span>{offer.promo_code}</span>
                          <Copy size={14} color="var(--color-accent)" />
                        </button>

                        <Link
                          to={offer.cta_link || "/shop"}
                          className="btn btn-outline btn-sm"
                          style={{ marginTop: "auto", width: "fit-content" }}
                        >
                          {offer.cta_label} <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Featured Restaurants */}
          <section className="section section-tinted">
            <div className="container">
              <div className="section-header">
                <div>
                  <span className="section-eyebrow">Local Culinary Partners</span>
                  <h2 className="section-title">Featured Restaurants</h2>
                  <p className="section-subtitle">
                    Savor chef-prepared meals delivered piping hot straight from top-rated kitchens.
                  </p>
                </div>
                <Link to="/restaurants" className="btn btn-accent btn-sm">
                  All Restaurants <ArrowRight size={15} />
                </Link>
              </div>

              <div className="grid-3">
                {restaurants.map((rest) => (
                  <RestaurantCard key={rest.id} restaurant={rest} />
                ))}
              </div>
            </div>
          </section>

          {/* Best-Selling Products */}
          <section className="section">
            <div className="container">
              <div className="section-header">
                <div>
                  <span className="section-eyebrow">Community Favorites</span>
                  <h2 className="section-title">Best-Selling Products</h2>
                </div>
                <Link to="/shop?sort=popular" className="btn btn-outline btn-sm">
                  Explore Bestsellers <ArrowRight size={15} />
                </Link>
              </div>

              <div className="grid-4">
                {bestsellers.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>

          {/* Customer Reviews */}
          {reviews.length > 0 && (
            <section className="section section-beige">
              <div className="container">
                <div className="section-header">
                  <div>
                    <span className="section-eyebrow">Real Stories</span>
                    <h2 className="section-title">Loved by Our Customers</h2>
                  </div>
                </div>

                <div className="grid-3">
                  {reviews.slice(0, 3).map((review) => (
                    <article key={review.id} className="review-card">
                      <div style={{ display: "flex", gap: 3 }}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={15}
                            fill={i < review.rating ? "#B66A50" : "none"}
                            color="#B66A50"
                          />
                        ))}
                      </div>
                      {review.title && (
                        <h4 style={{ fontSize: "1.12rem", lineHeight: 1.3 }}>{review.title}</h4>
                      )}
                      <p style={{ fontSize: "0.93rem", color: "var(--text-muted)", flex: 1 }}>
                        &ldquo;{review.comment}&rdquo;
                      </p>
                      <div style={{ paddingTop: 12, borderTop: "1px solid var(--border-soft)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                          {review.user_name}
                        </span>
                        <span style={{ fontSize: "0.78rem", color: "var(--color-accent)", fontWeight: 600 }}>
                          {review.product_name}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* Trust Bar */}
      <section className="section-tight">
        <div className="container">
          <div className="grid-3">
            <div className="card" style={{ padding: 26, display: "flex", gap: 16, alignItems: "center" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: "var(--bg-soft)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Truck size={22} color="var(--color-accent)" />
              </div>
              <div>
                <h4 style={{ fontSize: "1.08rem", marginBottom: 4 }}>Reliable Doorstep Delivery</h4>
                <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                  Free shipping on shopping orders over $75 &amp; express food drop-off.
                </p>
              </div>
            </div>
            <div className="card" style={{ padding: 26, display: "flex", gap: 16, alignItems: "center" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: "var(--bg-soft)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <ShieldCheck size={22} color="var(--color-accent)" />
              </div>
              <div>
                <h4 style={{ fontSize: "1.08rem", marginBottom: 4 }}>Cash on Delivery Only</h4>
                <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                  No online card details required. Inspect and pay conveniently on arrival.
                </p>
              </div>
            </div>
            <div className="card" style={{ padding: 26, display: "flex", gap: 16, alignItems: "center" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: "var(--bg-soft)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <UtensilsCrossed size={22} color="var(--color-accent)" />
              </div>
              <div>
                <h4 style={{ fontSize: "1.08rem", marginBottom: 4 }}>Unified Account &amp; Tracking</h4>
                <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                  Track products and restaurant meals side by side from one My Orders hub.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
