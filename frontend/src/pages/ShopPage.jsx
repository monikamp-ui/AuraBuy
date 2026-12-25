import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { EmptyState, LoadingState } from "../components/LoadingState";
import { api, buildQuery } from "../services/api";

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const category = searchParams.get("category") || "all";
  const sort = searchParams.get("sort") || "popular";
  const minPrice = searchParams.get("min_price") || "";
  const maxPrice = searchParams.get("max_price") || "";

  useEffect(() => {
    setSearchInput(searchParams.get("search") || "");
  }, [searchParams]);

  useEffect(() => {
    api
      .get("/categories/")
      .then((data) => setCategories(Array.isArray(data) ? data : data.results || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      setError("");
      try {
        const qs = buildQuery({
          search: searchParams.get("search") || "",
          category,
          sort,
          min_price: minPrice,
          max_price: maxPrice,
        });
        const data = await api.get(`/products/${qs}`);
        if (active) setProducts(data.results || data || []);
      } catch (err) {
        if (active) setError(err.message || "Failed to load products.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [searchParams, category, sort, minPrice, maxPrice]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam("search", searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearchParams({});
  };

  const hasFilters =
    Boolean(searchParams.get("search")) ||
    category !== "all" ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    sort !== "popular";

  return (
    <div className="container page-shell fade-in">
      <div
        className="card"
        style={{
          padding: "36px 38px",
          marginBottom: 28,
          backgroundColor: "var(--bg-secondary)",
          border: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
          flexWrap: "wrap",
        }}
      >
        <div>
          <span className="section-eyebrow">AuraBuy Marketplace</span>
          <h1 className="section-title">Shop Curated Essentials</h1>
          <p className="section-subtitle">
            Thoughtful electronics, warm apparel, home pieces, clean beauty, and leather goods —
            all with Cash on Delivery.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} style={{ display: "flex", gap: 10, width: "100%", maxWidth: 400 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <Search
              size={17}
              style={{
                position: "absolute",
                left: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-subtle)",
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 42, borderRadius: 999 }}
              placeholder="Search products or brands..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>
      </div>

      {/* Category Pills */}
      <div style={{ marginBottom: 20 }}>
        <div className="filter-pills">
          <button
            type="button"
            className={`pill-btn ${category === "all" ? "active" : ""}`}
            onClick={() => updateParam("category", "all")}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`pill-btn ${category === cat.slug ? "active" : ""}`}
              onClick={() => updateParam("category", cat.slug)}
            >
              {cat.name} ({cat.product_count})
            </button>
          ))}
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div
        className="card"
        style={{
          padding: "16px 22px",
          marginBottom: 28,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: "0.88rem" }}>
            <SlidersHorizontal size={15} color="var(--color-accent)" />
            Price:
          </span>
          <input
            type="number"
            min="0"
            placeholder="Min $"
            className="form-input"
            style={{ width: 96, padding: "8px 12px", borderRadius: 12 }}
            value={minPrice}
            onChange={(e) => updateParam("min_price", e.target.value)}
          />
          <span style={{ color: "var(--text-subtle)" }}>–</span>
          <input
            type="number"
            min="0"
            placeholder="Max $"
            className="form-input"
            style={{ width: 96, padding: "8px 12px", borderRadius: 12 }}
            value={maxPrice}
            onChange={(e) => updateParam("max_price", e.target.value)}
          />
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <X size={14} /> Clear Filters
            </button>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
            <strong>{products.length}</strong> products
          </span>
          <select
            className="form-select"
            style={{ width: "auto", padding: "9px 14px", borderRadius: 12 }}
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            aria-label="Sort products"
          >
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingState message="Fetching products..." />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag size={28} />}
          title="No products matched your filters"
          description="Try broadening your search term, clearing price bounds, or browsing another category."
          action={
            <button type="button" className="btn btn-primary" onClick={clearFilters}>
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
