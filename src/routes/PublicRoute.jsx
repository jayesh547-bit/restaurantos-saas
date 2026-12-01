import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../constants/routes';

export const PublicRoute = () => {
  const { isAuthenticated } = useAuth();

  // If already authenticated and visiting /login or /register, allow them to view or let them enter dashboard
  // We allow them to proceed or switch user, which is standard for commercial SaaS
  return <Outlet />;
};
