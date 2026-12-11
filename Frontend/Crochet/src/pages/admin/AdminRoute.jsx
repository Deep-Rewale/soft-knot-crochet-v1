import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from  "../../context/useAuth";

const AdminRoute = () => {
   const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (user?.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default AdminRoute
