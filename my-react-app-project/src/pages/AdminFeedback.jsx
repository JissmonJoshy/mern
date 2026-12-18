import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { Stars } from "../components/Stars";
import "../components/Reviews.css";

const SENTS = ["positive", "neutral", "negative"];

export default function AdminFeedback() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [testText, setTestText] = useState("");
  const [testRes, setTestRes] = useState(null);
  const [testErr, setTestErr] = useState("");

  const load = async () => {
    try {
      const res = await api.get("/reviews/all");
      setReviews(res.data);
    } catch {
      setMsg("Could not load feedback");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api.delete(`/reviews/${id}`);
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || "Delete failed");
    }
  };

  const analyzeOld = async () => {
    setBusy(true);
    setMsg("");
    try {
      const res = await api.post("/reviews/analyze-all");
      setMsg(`Analyzed ${res.data.analyzed} older review(s)`);
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || "Analysis failed");
    } finally {
      setBusy(false);
    }
  };

  const runTest = async (e) => {
    e.preventDefault();
    setTestRes(null);
    setTestErr("");
    try {
      const res = await api.post("/reviews/analyze-text", { text: testText });
      setTestRes(res.data);
    } catch (err) {
      setTestErr(err.response?.data?.message || "Test failed");
    }
  };

  const counts = useMemo(() => {
    const c = { positive: 0, neutral: 0, negative: 0 };
    reviews.forEach((r) => {
      if (c[r.sentiment] !== undefined) c[r.sentiment]++;
    });
    return c;
  }, [reviews]);

  const analyzed = counts.positive + counts.neutral + counts.negative;
  const missing = reviews.length - analyzed;

  const avg = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "0";

  const visible = reviews.filter((r) => filter === "all" || r.sentiment === filter);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h2 className="page-title">Customer Feedback</h2>
      <p style={{ marginBottom: 16 }}>
        <Link to="/admin">← Back to products</Link>
      </p>

      <div className="stats">
        <div className="stat-box"><h3>{reviews.length}</h3><p>Total Reviews</p></div>
        <div className="stat-box"><h3>{avg}</h3><p>Average Rating</p></div>
        <div className="stat-box"><h3>{counts.positive}</h3><p>Positive</p></div>
        <div className="stat-box"><h3>{counts.negative}</h3><p>Negative</p></div>
      </div>

      <div className="sent-chart">
        <h3>Sentiment Analysis (ML)</h3>
        {SENTS.map((s) => {
          const pct = analyzed ? Math.round((counts[s] / analyzed) * 100) : 0;
          return (
            <div className="sent-row" key={s}>
              <span className="lbl">{s}</span>
              <div className="sent-track">
                <div className={`sent-fill ${s}`} style={{ width: `${pct}%` }}></div>
              </div>
              <span className="num">{counts[s]} ({pct}%)</span>
            </div>
          );
        })}
        {missing > 0 && (
          <p style={{ marginTop: 8 }}>
            {missing} older review(s) have no sentiment yet.{" "}
            <button className="btn btn-sm" onClick={analyzeOld} disabled={busy}>
              {busy ? "Analyzing..." : "Analyze them"}
            </button>
          </p>
        )}
      </div>

      <form className="sent-tester" onSubmit={runTest}>
        <h3>Try the model</h3>
        <p className="hint">Type any review text and see what the ML model predicts.</p>
        <textarea
          rows="2"
          placeholder="Example: Great quality but the delivery was very late"
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
          required
        />
        <button className="btn btn-sm" type="submit">Analyze</button>
        {testErr && <p className="error">{testErr}</p>}
        {testRes && (
          <p className="res">
            Result: <span className={`sent-pill ${testRes.sentiment}`}>{testRes.sentiment}</span>{" "}
            (confidence {Math.round(testRes.confidence * 100)}%)
          </p>
        )}
      </form>

      {msg && <p className="success">{msg}</p>}

      <div className="ao-tabs">
        {["all", ...SENTS].map((t) => (
          <button
            key={t}
            className={`ao-tab ${filter === t ? "active" : ""}`}
            onClick={() => setFilter(t)}
            style={{ textTransform: "capitalize" }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Customer</th>
              <th>Rating</th>
              <th>Comment</th>
              <th>Sentiment</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: "center" }}>No feedback found</td>
              </tr>
            )}
            {visible.map((r) => (
              <tr key={r._id}>
                <td>{r.product?.name || "Deleted product"}</td>
                <td>{r.userName}</td>
                <td><Stars value={r.rating} /></td>
                <td style={{ maxWidth: 260 }}>{r.comment || "-"}</td>
                <td>
                  {r.sentiment ? (
                    <>
                      <span className={`sent-pill ${r.sentiment}`}>{r.sentiment}</span>
                      <span className="sent-src">
                        {r.sentimentSource === "ml"
                          ? `ML ${Math.round((r.sentimentConfidence || 0) * 100)}%`
                          : "from stars"}
                      </span>
                    </>
                  ) : (
                    <span className="sent-pill none">not analyzed</span>
                  )}
                </td>
                <td>{new Date(r.updatedAt).toLocaleDateString()}</td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(r._id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}