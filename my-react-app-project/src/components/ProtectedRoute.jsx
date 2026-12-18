import { Navigate, useLocation } from "react-router-dom";
import { getUser } from "../auth";

// role="admin": only admins
// role="user":  only normal logged-in users
// no role:      any logged-in person
export default function ProtectedRoute({ role, children }) {
  const user = getUser();
  const location = useLocation();

  if (!user || !localStorage.getItem("token")) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (role === "admin" && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }
  if (role === "user" && user.role === "admin") {
    return <Navigate to="/admin" replace />;
  }
  return children;
}