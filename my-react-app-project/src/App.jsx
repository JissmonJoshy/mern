import { Routes, Route, Link } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Cart from "./pages/Cart";
import MyOrders from "./pages/MyOrders";
import AdminDashboard from "./pages/AdminDashboard";
import AdminOrders from "./pages/AdminOrders";
import AdminFeedback from "./pages/AdminFeedback";

const Page = ({ children }) => <div className="container">{children}</div>;

const NotFound = () => (
  <Page>
    <div className="empty-box">
      <h2>404 - Page not found</h2>
      <p>The page you are looking for does not exist.</p>
      <Link to="/" className="btn">Go Home</Link>
    </div>
  </Page>
);

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Routes>
          {/* public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Page><Login /></Page>} />
          <Route path="/register" element={<Page><Register /></Page>} />
          <Route path="/cart" element={<Page><Cart /></Page>} />

          {/* logged-in users only */}
          <Route
            path="/orders"
            element={
              <ProtectedRoute role="user">
                <Page><MyOrders /></Page>
              </ProtectedRoute>
            }
          />

          {/* admin only */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <Page><AdminDashboard /></Page>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute role="admin">
                <Page><AdminOrders /></Page>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/feedback"
            element={
              <ProtectedRoute role="admin">
                <Page><AdminFeedback /></Page>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}