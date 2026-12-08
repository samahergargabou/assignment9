import { Navigate, useLocation } from "react-router";
import { useAuth } from "./AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { token } = useAuth();
  const location = useLocation();

  if (!token) {
    const from = location.pathname + location.search + location.hash;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  return children;
}
