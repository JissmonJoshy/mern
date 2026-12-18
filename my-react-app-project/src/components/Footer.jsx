import { Link } from "react-router-dom";
import { getUser } from "../auth";
import "./Footer.css";

export default function Footer() {
  const user = getUser();

  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-col">
          <h3 className="footer-logo">My<span>Shop</span></h3>
          <p>
            Quality products, honest prices and fast delivery. Shop with
            confidence, every day.
          </p>
        </div>

        <div className="footer-col">
          <h4>Shop</h4>
          <Link to="/">All Products</Link>
          <Link to="/cart">My Cart</Link>
          {user && user.role !== "admin" && <Link to="/orders">My Orders</Link>}
        </div>

        <div className="footer-col">
          <h4>Account</h4>
          {!user && <Link to="/login">Login</Link>}
          {!user && <Link to="/register">Register</Link>}
          {user?.role === "admin" && <Link to="/admin">Admin</Link>}
          {user && user.role !== "admin" && (
            <span>Logged in as {user.name}</span>
          )}
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <p>Kochi, Kerala, India</p>
          <p>support@myshop.com</p>
          <p>+91 98765 43210</p>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} MyShop. All rights reserved.
      </div>
    </footer>
  );
}