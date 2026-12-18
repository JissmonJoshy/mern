import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { imageUrl } from "../api";
import { FLOW, LABELS, PAY_LABELS } from "../orderUtils";
import { Stars, StarInput } from "../components/Stars";
import "./Orders.css";
import "../components/Reviews.css";

function ReviewBox({ item, existing, onSaved }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(existing?.rating || 0);
  const [comment, setComment] = useState(existing?.comment || "");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setErr("Please choose a star rating");
    setSaving(true);
    setErr("");
    try {
      await api.post("/reviews", { productId: item.product, rating, comment });
      setOpen(false);
      onSaved();
    } catch (error) {
      setErr(error.response?.data?.message || "Could not save review");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="review-item">
      <span>{item.name}</span>
      {!open && (
        <span>
          {existing && <Stars value={existing.rating} />}{" "}
          <button className="btn btn-sm" onClick={() => setOpen(true)}>
            {existing ? "Edit review" : "Rate & review"}
          </button>
        </span>
      )}
      {open && (
        <form className="review-form" onSubmit={submit}>
          <StarInput value={rating} onChange={setRating} />
          <textarea
            rows="3"
            maxLength={500}
            placeholder="Share your experience (optional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          {err && <p className="error">{err}</p>}
          <div className="form-actions">
            <button className="btn btn-sm" type="submit" disabled={saving}>
              {saving ? "Saving..." : "Submit"}
            </button>
            <button
              className="btn btn-gray btn-sm"
              type="button"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const [o, r] = await Promise.all([
        api.get("/orders/my"),
        api.get("/reviews/my"),
      ]);
      setOrders(o.data);
      setMyReviews(r.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.status === 401
          ? "Please log in to see your orders."
          : "Could not load orders. Is the backend running?"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancelOrder = async (id) => {
    if (!window.confirm("Cancel this order?")) return;
    setMsg("");
    try {
      await api.put(`/orders/${id}/cancel`);
      setMsg("Order cancelled");
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || "Could not cancel order");
    }
  };

  const reviewOf = (productId) =>
    myReviews.find((r) => r.product === productId);

  if (loading) return <p>Loading...</p>;

  if (error)
    return (
      <div className="empty-box">
        <p>{error}</p>
        <Link to="/login" className="btn">Login</Link>
      </div>
    );

  if (orders.length === 0)
    return (
      <div className="empty-box">
        <h2>No orders yet</h2>
        <Link to="/" className="btn">Start Shopping</Link>
      </div>
    );

  return (
    <div>
      <h2 className="page-title">My Orders</h2>
      {msg && <p className="success">{msg}</p>}

      {orders.map((order) => {
        const idx = FLOW.indexOf(order.status);
        const cancelled = order.status === "cancelled";
        const delivered = order.status === "delivered";
        const canCancel = ["placed", "packed"].includes(order.status);

        return (
          <div className="order-card" key={order._id}>
            <div className="order-head">
              <div>
                <small>Order ID</small>
                <p>#{order._id.slice(-8).toUpperCase()}</p>
              </div>
              <div>
                <small>Date</small>
                <p>{new Date(order.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <small>Total</small>
                <p>₹{order.total}</p>
              </div>
              <span className={`badge ${order.status}`}>
                {LABELS[order.status]}
              </span>
            </div>

            {cancelled ? (
              <div className="cancel-note">
                This order was cancelled.
                {order.paymentStatus === "refunded" &&
                  " Your payment will be refunded."}
              </div>
            ) : (
              <div className="tracker">
                {FLOW.map((s, i) => (
                  <div
                    key={s}
                    className={`tr-step ${i < idx ? "done" : ""} ${
                      i === idx ? "current" : ""
                    }`}
                  >
                    <div className="tr-dot">{i <= idx ? "✓" : i + 1}</div>
                    {LABELS[s]}
                  </div>
                ))}
              </div>
            )}

            <div className="ord-body">
              <ul className="ord-items">
                {order.items.map((it, n) => (
                  <li key={n}>
                    <img
                      src={
                        imageUrl(it.image) ||
                        "https://picsum.photos/seed/noimage/60/60"
                      }
                      alt={it.name}
                    />
                    <span className="nm">
                      {it.name} × {it.qty}
                    </span>
                    <strong>₹{it.price * it.qty}</strong>
                  </li>
                ))}
              </ul>

              <div className="ord-info">
                <h5>Payment</h5>
                <p>
                  {PAY_LABELS[order.paymentMethod]}{" "}
                  <span className={`pay-pill ${order.paymentStatus}`}>
                    {order.paymentStatus}
                  </span>
                </p>
                <h5>Delivery address</h5>
                <p>
                  {order.address?.fullName}
                  <br />
                  {order.address?.address}, {order.address?.city} -{" "}
                  {order.address?.pincode}
                  <br />
                  Phone: {order.address?.phone}
                </p>
                {canCancel && (
                  <div className="ord-actions">
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => cancelOrder(order._id)}
                    >
                      Cancel Order
                    </button>
                  </div>
                )}
              </div>
            </div>

            {delivered && (
              <div className="review-section">
                <h4>Rate your items</h4>
                {order.items.map((it) => (
                  <ReviewBox
                    key={it.product}
                    item={it}
                    existing={reviewOf(it.product)}
                    onSaved={load}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}