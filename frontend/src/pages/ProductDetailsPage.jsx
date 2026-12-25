import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import ProductCard from "../components/ProductCard";
import { EmptyState, LoadingState } from "../components/LoadingState";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api, formatMoney } from "../services/api";

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addProduct } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get(`/products/${slug}/`);
      setProduct(data);
      setQuantity(1);
      const relRes = await api.get(`/products/?category=${data.category_slug}`);
      const relList = (relRes.results || relRes || []).filter((p) => p.id !== data.id);
      setRelated(relList.slice(0, 4));
    } catch (err) {
      setError(err.message || "Product not found.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      showToast("Please sign in to add items to your cart.", "info");
      navigate("/login", { state: { from: `/shop/${slug}` } });
      return;
    }
    setAdding(true);
    try {
      await addProduct(product.id, quantity);
      showToast(`Added ${quantity} × "${product.name}" to your shopping bag.`, "success");
    } catch (err) {
      showToast(err.message || "Could not add to cart.", "error");
    } finally {
      setAdding(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast("Please write a short comment for your review.", "error");
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post(`/products/${product.slug}/reviews/`, {
        rating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      showToast("Thank you! Your review has been published.", "success");
      setReviewTitle("");
      setReviewComment("");
      await loadProduct();
    } catch (err) {
      showToast(err.message || "Could not submit review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-shell">
        <LoadingState message="Loading product details..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container page-shell">
        <EmptyState
          icon={<ShoppingBag size={28} />}
          title="Product not found"
          description={error || "This product may have been removed or moved."}
          action={
            <Link to="/shop" className="btn btn-primary">
              Back to Shop
            </Link>
          }
        />
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  return (
    <div className="container page-shell fade-in">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24, fontSize: "0.88rem", color: "var(--text-muted)" }}>
        <Link to="/shop" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600, color: "var(--color-dark)" }}>
          <ArrowLeft size={15} /> Shop
        </Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category_slug}`}>{product.category_name}</Link>
        <span>/</span>
        <span style={{ color: "var(--text-subtle)" }}>{product.name}</span>
      </div>

      <div className="grid-2" style={{ gap: 44, alignItems: "start", marginBottom: 68 }}>
        <div
          className="card"
          style={{ overflow: "hidden", padding: 12, borderRadius: "var(--radius-xl)" }}
        >
          <img
            src={product.image_url}
            alt={product.name}
            style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", borderRadius: 20 }}
          />
        </div>

        <div>
          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            <span className="badge badge-beige">{product.category_name}</span>
            {product.is_bestseller && <span className="badge badge-dark">Bestseller</span>}
            {product.discount_percent > 0 && (
              <span className="badge badge-accent">Save {product.discount_percent}%</span>
            )}
          </div>

          <p style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--color-accent)", marginBottom: 6 }}>
            {product.brand}
          </p>
          <h1 style={{ fontSize: "clamp(1.95rem, 3.2vw, 2.75rem)", marginBottom: 14 }}>
            {product.name}
          </h1>

          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 22 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={16}
                  fill={i < Math.round(Number(product.rating || 0)) ? "#B66A50" : "none"}
                  color="#B66A50"
                />
              ))}
              <span style={{ fontWeight: 700, marginLeft: 4 }}>
                {Number(product.rating || 0).toFixed(1)}
              </span>
            </div>
            <span style={{ color: "var(--text-subtle)" }}>
              {product.review_count} {product.review_count === 1 ? "review" : "reviews"}
            </span>
            <span style={{ color: "var(--text-subtle)" }}>·</span>
            <span style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              {product.sales_count} sold
            </span>
          </div>

          <div className="price-block" style={{ marginBottom: 22 }}>
            <span style={{ fontSize: "2.1rem", fontWeight: 700, color: "var(--color-dark)" }}>
              {formatMoney(product.price)}
            </span>
            {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
              <span style={{ fontSize: "1.15rem", color: "var(--text-subtle)", textDecoration: "line-through" }}>
                {formatMoney(product.compare_at_price)}
              </span>
            )}
          </div>

          <p style={{ color: "var(--text-muted)", fontSize: "1rem", lineHeight: 1.7, marginBottom: 24 }}>
            {product.description}
          </p>

          <div style={{ marginBottom: 24 }}>
            {outOfStock ? (
              <span className="badge badge-error">Currently Out of Stock</span>
            ) : (
              <span className="badge badge-success">
                <CheckCircle2 size={14} /> In Stock ({product.stock} available)
              </span>
            )}
            {product.sku && (
              <span style={{ marginLeft: 12, fontSize: "0.82rem", color: "var(--text-subtle)" }}>
                SKU: {product.sku}
              </span>
            )}
          </div>

          {/* Quantity & CTA */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginBottom: 28 }}>
            <div className="qty-stepper" style={{ padding: 5 }}>
              <button
                type="button"
                className="qty-btn"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || outOfStock}
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>
              <span className="qty-val">{quantity}</span>
              <button
                type="button"
                className="qty-btn"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                disabled={quantity >= product.stock || outOfStock}
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ flex: 1, minWidth: 210 }}
              onClick={handleAddToCart}
              disabled={adding || outOfStock}
            >
              <ShoppingBag size={18} />
              {outOfStock ? "Out of Stock" : adding ? "Adding to Bag..." : "Add to Shopping Bag"}
            </button>
          </div>

          <div className="card" style={{ padding: 20, backgroundColor: "var(--bg-soft)", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.9rem" }}>
              <Truck size={18} color="var(--color-accent)" />
              <span>Free standard shipping on shopping orders over $75.00</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.9rem" }}>
              <ShieldCheck size={18} color="var(--color-accent)" />
              <span>Pay safely with Cash on Delivery upon arrival</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section style={{ marginBottom: 68 }}>
        <h2 className="section-title" style={{ marginBottom: 24 }}>
          Customer Reviews ({product.reviews?.length || 0})
        </h2>

        <div className="grid-2" style={{ gap: 28, alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {!product.reviews || product.reviews.length === 0 ? (
              <div className="card" style={{ padding: 28, color: "var(--text-muted)" }}>
                No reviews yet. Be the first to share your thoughts on this product!
              </div>
            ) : (
              product.reviews.map((rev) => (
                <div key={rev.id} className="review-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", gap: 3 }}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < rev.rating ? "#B66A50" : "none"}
                          color="#B66A50"
                        />
                      ))}
                    </div>
                    <span style={{ fontSize: "0.78rem", color: "var(--text-subtle)" }}>
                      {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {rev.title && <h4 style={{ fontSize: "1.05rem" }}>{rev.title}</h4>}
                  <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>{rev.comment}</p>
                  <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>{rev.user_name}</span>
                </div>
              ))
            )}
          </div>

          <div className="card" style={{ padding: 28 }}>
            <h3 style={{ fontSize: "1.35rem", marginBottom: 8 }}>Write a Review</h3>
            {isAuthenticated ? (
              <form onSubmit={handleSubmitReview}>
                <div className="form-group">
                  <label className="form-label">Your Rating</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        style={{ background: "none", border: "none", padding: 4 }}
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          size={22}
                          fill={star <= rating ? "#B66A50" : "none"}
                          color="#B66A50"
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Headline (optional)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Summarize your experience"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Comment</label>
                  <textarea
                    rows={4}
                    className="form-textarea"
                    placeholder="Share what you liked about quality, fit, or delivery..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? "Publishing..." : "Submit Review"}
                </button>
              </form>
            ) : (
              <div>
                <p style={{ color: "var(--text-muted)", marginBottom: 18 }}>
                  Sign in to leave a verified review for this product.
                </p>
                <Link
                  to="/login"
                  state={{ from: `/shop/${slug}` }}
                  className="btn btn-outline btn-sm"
                >
                  Sign In to Review
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="section-title" style={{ marginBottom: 24 }}>
            You May Also Like
          </h2>
          <div className="grid-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
