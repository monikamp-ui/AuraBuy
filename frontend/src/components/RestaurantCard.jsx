import { Link } from "react-router-dom";
import { Bike, Clock, Star } from "lucide-react";
import { formatMoney } from "../services/api";

export default function RestaurantCard({ restaurant }) {
  return (
    <Link to={`/restaurants/${restaurant.slug}`} className="restaurant-card">
      <div className="restaurant-media">
        <img src={restaurant.image_url} alt={restaurant.name} loading="lazy" />
        <div className="restaurant-rating-pill">
          <Star size={14} fill="#B66A50" color="#B66A50" />
          <span>{Number(restaurant.rating || 0).toFixed(1)}</span>
          <span style={{ color: "var(--text-subtle)", fontWeight: 500 }}>
            ({restaurant.review_count})
          </span>
        </div>
        <div style={{ position: "absolute", top: 12, left: 12, display: "flex", gap: 6 }}>
          <span className="badge badge-dark">{restaurant.cuisine_type}</span>
          {!restaurant.is_open && <span className="badge badge-error">Closed</span>}
        </div>
      </div>

      <div className="restaurant-body">
        <h3 style={{ fontSize: "1.28rem", marginBottom: 6 }}>{restaurant.name}</h3>
        <p
          style={{
            fontSize: "0.88rem",
            color: "var(--text-muted)",
            marginBottom: 14,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {restaurant.description}
        </p>

        <div className="restaurant-meta-row">
          <span className="restaurant-meta-item">
            <Clock size={14} color="var(--color-accent)" />
            {restaurant.delivery_time_label}
          </span>
          <span className="restaurant-meta-item">
            <Bike size={14} color="var(--color-accent)" />
            {Number(restaurant.delivery_fee) === 0
              ? "Free delivery"
              : `${formatMoney(restaurant.delivery_fee)} delivery`}
          </span>
          <span style={{ marginLeft: "auto", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-dark)" }}>
            Min {formatMoney(restaurant.min_order)}
          </span>
        </div>
      </div>
    </Link>
  );
}
