import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../constants/routes';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

export const ProtectedRoute = ({ allowedRoles = [], requireAuthInCloudOnly = false }) => {
  const { isAuthenticated, normalizedRole, isInitializing, isCloudAuth } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-lavender-50 flex items-center justify-center">
        <LoadingSpinner size="md" text="Verifying RestaurantOS session..." />
      </div>
    );
  }

  // Operations KDS (/kitchen) enforces staff login when Supabase backend is active,
  // while remaining directly accessible in local demo mode.
  if (requireAuthInCloudOnly && !isCloudAuth) {
    return <Outlet />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(normalizedRole)) {
    // Prevent kitchen_staff or customers from entering management-only subroutes,
    // without hijacking Dashboard navigation straight to full-screen /kitchen.
    if (normalizedRole === 'customer') {
      return <Navigate to={ROUTES.getOrderUrl()} replace />;
    }
    if (location.pathname !== ROUTES.DASHBOARD) {
      return <Navigate to={ROUTES.DASHBOARD} replace />;
    }
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
};
