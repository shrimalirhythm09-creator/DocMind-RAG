
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface ProtectedRouteProps {
  children?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const token = useAuthStore((state) => state.token);

  // Redirect unauthenticated users to the login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Render children when provided, otherwise render nested routes
  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
