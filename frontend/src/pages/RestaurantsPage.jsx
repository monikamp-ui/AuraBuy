import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, UtensilsCrossed } from "lucide-react";
import RestaurantCard from "../components/RestaurantCard";
import { EmptyState, LoadingState } from "../components/LoadingState";
import { api, buildQuery } from "../services/api";

export default function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [cuisines, setCuisines] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");

  const cuisine = searchParams.get("cuisine") || "all";
  const sort = searchParams.get("sort") || "rating";

  useEffect(() => {
    api
      .get("/restaurants/cuisines/")
      .then((data) => setCuisines(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const qs = buildQuery({
          search: searchParams.get("search") || "",
          cuisine,
          sort,
        });
        const data = await api.get(`/restaurants/${qs}`);
        if (active) setRestaurants(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        if (active) setError(err.message || "Could not load restaurants.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [searchParams, cuisine, sort]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateParam("search", searchInput.trim());
  };

  return (
    <div className="container page-shell fade-in">
      <div
        className="card"
        style={{
          padding: "38px 40px",
          marginBottom: 28,
          backgroundColor: "var(--color-dark)",
          color: "#FFF1E6",
          border: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
          flexWrap: "wrap",
        }}
      >
        <div>
          <span className="section-eyebrow" style={{ color: "#E8CFC0" }}>
            AuraBuy Dining
          </span>
          <h1 className="section-title" style={{ color: "#FFF1E6" }}>
            Fresh Meals From Local Kitchens
          </h1>
          <p style={{ color: "rgba(255,241,230,0.78)", marginTop: 8, maxWidth: 540 }}>
            Discover chef-driven restaurants, filter by cuisine, and order dinner straight to your
            door with Cash on Delivery.
          </p>
        </div>

        <form onSubmit={handleSearch} style={{ display: "flex", gap: 10, width: "100%", maxWidth: 400 }}>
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
              placeholder="Search restaurants or dishes..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-accent btn-sm">
            Find Food
          </button>
        </form>
      </div>

      {/* Cuisine Filters */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 28,
        }}
      >
        <div className="filter-pills">
          <button
            type="button"
            className={`pill-btn ${cuisine === "all" ? "active" : ""}`}
            onClick={() => updateParam("cuisine", "all")}
          >
            All Cuisines
          </button>
          {cuisines.map((c) => (
            <button
              key={c}
              type="button"
              className={`pill-btn ${cuisine.toLowerCase() === c.toLowerCase() ? "active" : ""}`}
              onClick={() => updateParam("cuisine", c)}
            >
              {c}
            </button>
          ))}
        </div>

        <select
          className="form-select"
          style={{ width: "auto", padding: "9px 14px", borderRadius: 12 }}
          value={sort}
          onChange={(e) => updateParam("sort", e.target.value)}
          aria-label="Sort restaurants"
        >
          <option value="rating">Top Rated</option>
          <option value="delivery_time">Fastest Delivery</option>
          <option value="delivery_fee">Lowest Delivery Fee</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <LoadingState message="Discovering restaurants near you..." />
      ) : restaurants.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed size={28} />}
          title="No restaurants found"
          description="Try another cuisine filter or clear your search query."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSearchInput("");
                setSearchParams({});
              }}
            >
              Show All Restaurants
            </button>
          }
        />
      ) : (
        <div className="grid-3">
          {restaurants.map((rest) => (
            <RestaurantCard key={rest.id} restaurant={rest} />
          ))}
        </div>
      )}
    </div>
  );
}
