import { useEffect, useState } from "react";
import api from "../api";
import { Stars } from "./Stars";
import "./Reviews.css";

export default function ReviewsModal({ product, onClose }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/reviews/product/${product._id}`)
      .then((res) => setReviews(res.data))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, [product._id]);

  const avg = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="rv-backdrop" onClick={onClose}>
      <div className="rv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rv-top">
          <h3>{product.name}: Reviews</h3>
          <button className="rv-close" onClick={onClose}>×</button>
        </div>

        {loading && <p>Loading...</p>}

        {!loading && reviews.length === 0 && (
          <p style={{ marginTop: 14 }}>
            No reviews yet. Customers can review this product after delivery.
          </p>
        )}

        {reviews.length > 0 && (
          <div className="rv-avg">
            <strong>{avg.toFixed(1)}</strong>
            <Stars value={avg} />
            <span>({reviews.length} review{reviews.length > 1 ? "s" : ""})</span>
          </div>
        )}

        {reviews.map((r) => (
          <div className="rv-card" key={r._id}>
            <Stars value={r.rating} /> <strong>{r.userName || "Customer"}</strong>
            {r.comment && <p>{r.comment}</p>}
            <small>{new Date(r.updatedAt).toLocaleDateString()}</small>
          </div>
        ))}
      </div>
    </div>
  );
}