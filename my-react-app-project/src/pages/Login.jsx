import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { saveAuth, getUser } from "../auth";
import "./Auth.css";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // already logged in? go away from the login page
  const existing = getUser();
  if (existing) {
    return <Navigate to={existing.role === "admin" ? "/admin" : "/"} replace />;
  }

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", form);
      saveAuth(res.data);
      const from = location.state?.from;
      if (res.data.user.role === "admin") navigate("/admin", { replace: true });
      else navigate(from || "/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Cannot reach the server. Is the backend running?"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="au-page">
      <div className="au-card">
        <div className="au-head">
          <h2>Welcome back</h2>
          <p>Login to continue shopping</p>
        </div>

        {error && <div className="au-alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Email</label>
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <div className="au-pass">
            <input
              type={show ? "text" : "password"}
              name="password"
              placeholder="Your password"
              value={form.password}
              onChange={handleChange}
              required
            />
            <button type="button" onClick={() => setShow(!show)}>
              {show ? "Hide" : "Show"}
            </button>
          </div>

          <button className="au-btn" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="au-foot">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}