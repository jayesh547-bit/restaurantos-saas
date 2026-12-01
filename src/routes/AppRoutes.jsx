import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../constants/routes';

// Layouts
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';

// Route Guards
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';

// Auth Pages
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';

// Dashboard Sub-pages
import { DashboardOverviewPage } from '../pages/dashboard/DashboardOverviewPage';
import { DashboardOrdersPage } from '../pages/dashboard/DashboardOrdersPage';
import { DashboardMenuPage } from '../pages/dashboard/DashboardMenuPage';
import { DashboardKitchenPage } from '../pages/dashboard/DashboardKitchenPage';
import { DashboardCustomersPage } from '../pages/dashboard/DashboardCustomersPage';
import { DashboardPaymentsPage } from '../pages/dashboard/DashboardPaymentsPage';
import { DashboardAnalyticsPage } from '../pages/dashboard/DashboardAnalyticsPage';
import { DashboardStaffPage } from '../pages/dashboard/DashboardStaffPage';
import { DashboardAutomationPage } from '../pages/dashboard/DashboardAutomationPage';
import { DashboardSettingsPage } from '../pages/dashboard/DashboardSettingsPage';

// Public & Operations Pages
import { CustomerOrderPage } from '../pages/customer/CustomerOrderPage';
import { CustomerTrackPage } from '../pages/customer/CustomerTrackPage';
import { KitchenPage } from '../pages/kitchen/KitchenPage';
import { NotFoundPage } from '../pages/NotFoundPage';

// Handles `/` and legacy QR hash URLs such as `/#table-03` cleanly
const RootRedirect = () => {
  const location = useLocation();
  const hashMatch = (location.hash || '').match(/^#table-(\w+)/i);
  if (hashMatch) {
    return <Navigate to={`${ROUTES.getOrderUrl()}?table=${encodeURIComponent(hashMatch[1])}`} replace />;
  }
  return <Navigate to={ROUTES.DASHBOARD} replace />;
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Root redirects cleanly to Dashboard (or Customer Ordering if `#table-XX` QR hash present) */}
      <Route path="/" element={<RootRedirect />} />

      {/* Auth Routes with 3D Experience Hero Layout */}
      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
          <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
        </Route>
      </Route>

      {/* Protected Dashboard Routes inside single consistent DashboardLayout + Outlet */}
      <Route element={<ProtectedRoute allowedRoles={['owner', 'admin', 'kitchen_staff', 'waiter']} />}>
        <Route element={<DashboardLayout />}>
          <Route path={ROUTES.DASHBOARD} element={<DashboardOverviewPage />} />
          <Route path={ROUTES.ORDERS} element={<DashboardOrdersPage />} />
          <Route path={ROUTES.DASHBOARD_KITCHEN} element={<DashboardKitchenPage />} />

          {/* Management-Restricted Routes */}
          <Route element={<ProtectedRoute allowedRoles={['owner', 'admin']} />}>
            <Route path={ROUTES.MENU} element={<DashboardMenuPage />} />
            <Route path={ROUTES.CUSTOMERS} element={<DashboardCustomersPage />} />
            <Route path={ROUTES.PAYMENTS} element={<DashboardPaymentsPage />} />
            <Route path={ROUTES.ANALYTICS} element={<DashboardAnalyticsPage />} />
            <Route path={ROUTES.STAFF} element={<DashboardStaffPage />} />
            <Route path={ROUTES.AUTOMATION} element={<DashboardAutomationPage />} />
            <Route path={ROUTES.SETTINGS} element={<DashboardSettingsPage />} />
          </Route>
        </Route>
      </Route>

      {/* Public Customer Digital Ordering & Tracking */}
      <Route path="/order" element={<Navigate to={ROUTES.getOrderUrl()} replace />} />
      <Route path="/customer" element={<Navigate to={ROUTES.getOrderUrl()} replace />} />
      <Route path={ROUTES.ORDER} element={<CustomerOrderPage />} />
      <Route path={ROUTES.TRACK} element={<CustomerTrackPage />} />

      {/* Dedicated Kitchen Display System (KDS) */}
      <Route
        element={
          <ProtectedRoute
            requireAuthInCloudOnly
            allowedRoles={['owner', 'admin', 'kitchen_staff']}
          />
        }
      >
        <Route path={ROUTES.KITCHEN} element={<KitchenPage />} />
      </Route>

      {/* 404 Fallback Catch-All */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
