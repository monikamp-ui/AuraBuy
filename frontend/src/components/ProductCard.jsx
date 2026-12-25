import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Star } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { formatMoney } from "../services/api";

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addProduct } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToast("Please sign in to save items to your cart.", "info");
      navigate("/login", { state: { from: `/shop/${product.slug}` } });
      return;
    }

    setAdding(true);
    try {
      await addProduct(product.id, 1);
      showToast(`Added "${product.name}" to your shopping bag.`, "success");
    } catch (err) {
      showToast(err.message || "Could not add product to cart.", "error");
    } finally {
      setAdding(false);
    }
  };

  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <Link to={`/shop/${product.slug}`} className="product-card-media">
        <img src={product.image_url} alt={product.name} loading="lazy" />
        <div className="product-card-badges">
          {product.discount_percent > 0 && (
            <span className="badge badge-accent">-{product.discount_percent}%</span>
          )}
          {product.is_bestseller && !outOfStock && (
            <span className="badge badge-dark">Bestseller</span>
          )}
          {outOfStock && <span className="badge badge-error">Out of Stock</span>}
          {!outOfStock && product.stock <= 6 && (
            <span className="badge badge-warning">Only {product.stock} left</span>
          )}
        </div>
      </Link>

      <div className="product-card-body">
        <div className="product-card-meta">
          <span>{product.category_name}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600, color: "var(--color-dark)" }}>
            <Star size={13} fill="#B66A50" color="#B66A50" />
            {Number(product.rating || 0).toFixed(1)}
          </span>
        </div>

        <Link to={`/shop/${product.slug}`}>
          <h3 className="product-card-title">{product.name}</h3>
        </Link>

        {product.short_description && (
          <p className="product-card-desc">{product.short_description}</p>
        )}

        <div className="product-card-footer">
          <div className="price-block">
            <span className="price-current">{formatMoney(product.price)}</span>
            {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
              <span className="price-old">{formatMoney(product.compare_at_price)}</span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleAdd}
            disabled={adding || outOfStock}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag size={14} />
            {outOfStock ? "Sold Out" : adding ? "Adding..." : "Add"}
          </button>
        </div>
      </div>
    </article>
  );
}
