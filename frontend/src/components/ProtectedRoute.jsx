import { Navigate } from "react-router-dom";
import { getHomePath } from "../utils/roles";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "./LoadingScreen";

/**
 * Membatasi akses rute berdasarkan status login dan role.
 * - Belum login  -> /login
 * - Role berbeda -> dashboard sesuai role-nya
 */
const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }
  return children;
};

export default ProtectedRoute;
