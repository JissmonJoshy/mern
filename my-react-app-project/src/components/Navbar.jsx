import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import "./Navbar.css";


const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

const readCount = () => {
  try {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    return cart.reduce((n, i) => n + i.qty, 0);
  } catch {
    return 0;
  }
};

export default function Navbar() {
  const [user, setUser] = useState(readUser);
  const [count, setCount] = useState(readCount);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // refresh when cart or login changes
  useEffect(() => {
    const refresh = () => {
      setUser(readUser());
      setCount(readCount());
    };
    window.addEventListener("cartUpdated", refresh);
    window.addEventListener("authChanged", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("cartUpdated", refresh);
      window.removeEventListener("authChanged", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // close mobile menu when the page changes
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("authChanged"));
    navigate("/");
  };

  const isAdmin = user?.role === "admin";

  return (
    <header className="site-header">
      <div className="topbar">
        Free delivery on orders above ₹999 &nbsp;|&nbsp; Easy 7-day returns
      </div>

      <nav className="nav-main">
        <Link to="/" className="nav-logo">
          My<span>Shop</span>
        </Link>

        <button
          className={`nav-toggle ${open ? "active" : ""}`}
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <ul className={`nav-links ${open ? "show" : ""}`}>
          <li><NavLink to="/" end>Home</NavLink></li>

          {!user && (
            <>
              <li><NavLink to="/login">Login</NavLink></li>
              <li>
                <Link to="/register" className="nav-cta">Register</Link>
              </li>
            </>
          )}

          {user && !isAdmin && (
            <>
              <li><NavLink to="/orders">My Orders</NavLink></li>
              <li>
                <NavLink to="/cart" className="nav-cart">
                  Cart
                  {count > 0 && <b className="cart-badge">{count}</b>}
                </NavLink>
              </li>
            </>
          )}

          {isAdmin && (
            <>
              <li><NavLink to="/admin" end>Products</NavLink></li>
              <li><NavLink to="/admin/orders">Orders</NavLink></li>
              <li><NavLink to="/admin/feedback">Feedback</NavLink></li>
            </>
          )}

          {!user && (
            <li>
              <NavLink to="/cart" className="nav-cart">
                Cart
                {count > 0 && <b className="cart-badge">{count}</b>}
              </NavLink>
            </li>
          )}

          {user && (
            <li className="nav-user">
              <span className="avatar">{user.name?.charAt(0).toUpperCase()}</span>
              <span className="uname">{user.name}</span>
              <button className="nav-logout" onClick={logout}>Logout</button>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}