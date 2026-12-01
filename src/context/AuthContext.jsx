import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export const normalizeUserRole = (role) => {
  if (!role) return 'guest';
  if (role === 'manager') return 'admin';
  if (role === 'kitchen') return 'kitchen_staff';
  return role;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => authService.getCurrentSession());
  const [isInitializing, setIsInitializing] = useState(() => isSupabaseConfigured);
  const [loading, setLoading] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsInitializing(false);
      return;
    }

    let mounted = true;
    authService
      .restoreSession()
      .then((hydratedUser) => {
        if (mounted) {
          setUser(hydratedUser);
        }
      })
      .catch((err) => {
        console.error('[AuthContext] Session restore failed:', err);
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setIsInitializing(false);
      });

    const unsubscribe = authService.onAuthStateChange(({ event, user: nextUser }) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }
      setUser(nextUser);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async ({ email, password, role }) => {
    setLoading(true);
    try {
      const result = await authService.login({ email, password, role });
      setUser(result.user);
      return result.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (data) => {
    setLoading(true);
    try {
      const result = await authService.register(data);
      if (result.user) {
        setUser(result.user);
      }
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await authService.logout();
      setUser(null);
      setIsPasswordRecovery(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    setLoading(true);
    try {
      return await authService.requestPasswordReset(email);
    } finally {
      setLoading(false);
    }
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    setLoading(true);
    try {
      const res = await authService.updatePassword(newPassword);
      setIsPasswordRecovery(false);
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const switchRestaurant = useCallback(async (restaurantId) => {
    setLoading(true);
    try {
      const updatedUser = await authService.switchRestaurant(restaurantId);
      if (updatedUser) setUser(updatedUser);
      return updatedUser;
    } finally {
      setLoading(false);
    }
  }, []);

  const switchRole = useCallback(async (roleKey) => {
    if (isSupabaseConfigured) return; // Role switching blocked in live RLS mode
    const demoUsers = authService.getDemoUsers();
    if (demoUsers[roleKey]) {
      setUser(demoUsers[roleKey]);
      localStorage.setItem('restaurantos_auth_session', JSON.stringify(demoUsers[roleKey]));
    }
  }, []);

  const normalizedRole = normalizeUserRole(user?.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'guest',
        normalizedRole,
        restaurantId: user?.restaurantId || null,
        restaurantSlug: user?.restaurantSlug || 'aura-dining',
        memberships: user?.memberships || [],
        isAuthenticated: Boolean(user),
        isInitializing,
        isLoading: loading,
        isCloudAuth: isSupabaseConfigured,
        isPasswordRecovery,
        login,
        register,
        logout,
        requestPasswordReset,
        updatePassword,
        switchRestaurant,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
