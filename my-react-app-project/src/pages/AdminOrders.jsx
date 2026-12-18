import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { imageUrl } from "../api";
import { FLOW, LABELS, PAY_LABELS } from "../orderUtils";
import "./Orders.css";

const TABS = ["all", ...FLOW, "cancelled"];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState({}); // orderId -> chosen status

  const load = useCallback(async () => {
    try {
      const res = await api.get("/orders");
      setOrders(res.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.status === 403 || err.response?.status === 401
          ? "Admin access only. Please log in as admin."
          : "Could not load orders."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(
    () => ({
      total: orders.length,
      active: orders.filter(
        (o) => !["delivered", "cancelled"].includes(o.status)
      ).length,
      delivered: orders.filter((o) => o.status === "delivered").length,
      revenue: orders
        .filter((o) => o.status !== "cancelled")
        .reduce((s, o) => s + o.total, 0),
    }),
    [orders]
  );

  const visible = orders.filter((o) => {
    const text = `${o._id} ${o.user?.name || ""} ${o.user?.email || ""}`.toLowerCase();
    return (
      (tab === "all" || o.status === tab) &&
      text.includes(search.toLowerCase())
    );
  });

  // only forward steps (and cancel) are offered
  const optionsFor = (status) => [
    ...FLOW.slice(FLOW.indexOf(status) + 1),
    "cancelled",
  ];

  const updateStatus = async (order) => {
    const status = picked[order._id];
    if (!status) return;
    setMsg("");
    try {
      await api.put(`/orders/${order._id}/status`, { status });
      setMsg(`Order #${order._id.slice(-8).toUpperCase()} updated to ${LABELS[status]}`);
      setPicked((p) => ({ ...p, [order._id]: "" }));
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || "Update failed");
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error)
    return (
      <div className="empty-box">
        <p className="error">{error}</p>
        <Link to="/login" className="btn">Login</Link>
      </div>
    );

  return (
    <div>
      <h2 className="page-title">Manage Orders</h2>
      <p style={{ marginBottom: 16 }}>
        <Link to="/admin">← Back to products</Link>
      </p>

      <div className="stats">
        <div className="stat-box"><h3>{stats.total}</h3><p>Total Orders</p></div>
        <div className="stat-box"><h3>{stats.active}</h3><p>In Progress</p></div>
        <div className="stat-box"><h3>{stats.delivered}</h3><p>Delivered</p></div>
        <div className="stat-box"><h3>₹{stats.revenue}</h3><p>Revenue</p></div>
      </div>

      <div className="ao-filters">
        <input
          placeholder="Search by customer name, email or order ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="ao-tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`ao-tab ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t === "all" ? "All" : LABELS[t]}
          </button>
        ))}
      </div>

      {msg && <p className="success">{msg}</p>}
      {visible.length === 0 && <div className="empty-box">No orders found.</div>}

      {visible.map((order) => {
        const final = ["delivered", "cancelled"].includes(order.status);
        return (
          <div className="order-card" key={order._id}>
            <div className="order-head">
              <div>
                <small>Order ID</small>
                <p>#{order._id.slice(-8).toUpperCase()}</p>
              </div>
              <div>
                <small>Customer</small>
                <p>{order.user?.name || "Deleted user"}</p>
              </div>
              <div>
                <small>Date</small>
                <p>{new Date(order.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <small>Total</small>
                <p>₹{order.total}</p>
              </div>
              <span className={`badge ${order.status}`}>{LABELS[order.status]}</span>
            </div>

            <div className="ord-body">
              <ul className="ord-items">
                {order.items.map((it, n) => (
                  <li key={n}>
                    <img
                      src={imageUrl(it.image) || "https://picsum.photos/seed/noimage/60/60"}
                      alt={it.name}
                    />
                    <span className="nm">{it.name} × {it.qty}</span>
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
                <h5>Ship to</h5>
                <p>
                  {order.address?.fullName}, {order.address?.phone}
                  <br />
                  {order.address?.address}, {order.address?.city} -{" "}
                  {order.address?.pincode}
                </p>
                <p>{order.user?.email}</p>

                <h5>Update status</h5>
                {final ? (
                  <p>This order is {order.status}. No more changes.</p>
                ) : (
                  <div className="status-box">
                    <select
                      value={picked[order._id] || ""}
                      onChange={(e) =>
                        setPicked({ ...picked, [order._id]: e.target.value })
                      }
                    >
                      <option value="">Choose status...</option>
                      {optionsFor(order.status).map((s) => (
                        <option key={s} value={s}>{LABELS[s]}</option>
                      ))}
                    </select>
                    <button
                      className="btn btn-sm"
                      disabled={!picked[order._id]}
                      onClick={() => updateStatus(order)}
                    >
                      Update
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}