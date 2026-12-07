import React from 'react'
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from  "../../context/useAuth";

const AdminRoute = () => {
   const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  // Customer tries to access admin page
  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  // Only admins can access
  return <Outlet />;
}

export default AdminRoute