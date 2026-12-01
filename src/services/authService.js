// RestaurantOS Authentication Service
// Uses Supabase Auth + multi-tenant restaurant_members when .env.local is configured,
// and falls back cleanly to local demo mode when Supabase credentials are absent.

import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AUTH_STORAGE_KEY = 'restaurantos_auth_session';
const ACTIVE_RESTAURANT_KEY = 'restaurantos_active_restaurant_id';
const PENDING_ONBOARDING_KEY = 'restaurantos_pending_onboarding';

const DEMO_USERS = {
  owner: {
    id: 'USR-OWNER-01',
    name: 'Chef Alessandro Rossi',
    email: 'owner@restaurantos.io',
    role: 'owner',
    restaurantId: 'demo-aura-dining',
    restaurantSlug: 'aura-dining',
    restaurantName: 'AURA Dining & Lounge',
    avatar: 'AR',
  },
  manager: {
    id: 'USR-MGR-02',
    name: 'Priya Sharma',
    email: 'manager@restaurantos.io',
    role: 'manager',
    restaurantId: 'demo-aura-dining',
    restaurantSlug: 'aura-dining',
    restaurantName: 'AURA Dining & Lounge',
    avatar: 'PS',
  },
  kitchen: {
    id: 'USR-CHEF-03',
    name: 'Kenji Takahashi',
    email: 'kitchen@restaurantos.io',
    role: 'kitchen',
    restaurantId: 'demo-aura-dining',
    restaurantSlug: 'aura-dining',
    restaurantName: 'AURA Dining & Lounge',
    avatar: 'KT',
  },
};

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .map((n) => n[0] || '')
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'OS';

const toSlug = (name = '') =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `venue-${Date.now()}`;

const completePendingOnboardingIfNeeded = async () => {
  try {
    const raw = localStorage.getItem(PENDING_ONBOARDING_KEY);
    if (!raw || !supabase) return;
    const pending = JSON.parse(raw);
    if (pending?.restaurantName) {
      await supabase.rpc('onboard_new_restaurant', {
        p_restaurant_name: pending.restaurantName,
        p_slug: pending.slug || toSlug(pending.restaurantName),
        p_owner_name: pending.ownerName || null,
        p_cuisine: pending.cuisineType || 'Modern Gastronomy',
      });
    }
    localStorage.removeItem(PENDING_ONBOARDING_KEY);
  } catch (err) {
    console.warn('[authService] Deferred restaurant onboarding failed:', err);
  }
};

const hydrateSupabaseUser = async (authUser) => {
  if (!authUser || !supabase) return null;

  await completePendingOnboardingIfNeeded();

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
    supabase
      .from('restaurant_members')
      .select(
        'id, restaurant_id, role, is_active, restaurants(id, name, slug, logo_url, tagline, currency, currency_symbol, tax_percentage, service_charge_percentage)'
      )
      .eq('user_id', authUser.id)
      .eq('is_active', true),
  ]);

  const activeList = Array.isArray(memberships) ? memberships : [];
  const preferredRestId = localStorage.getItem(ACTIVE_RESTAURANT_KEY);
  const chosenMembership =
    activeList.find((m) => m.restaurant_id === preferredRestId) ||
    activeList.find((m) => m.restaurant_id === profile?.default_restaurant_id) ||
    activeList[0] ||
    null;

  const fullName =
    profile?.full_name ||
    authUser.user_metadata?.full_name ||
    authUser.email?.split('@')[0] ||
    'Restaurant Member';

  const resolvedRole = chosenMembership?.role || profile?.role || 'customer';

  return {
    id: authUser.id,
    email: authUser.email,
    name: fullName,
    role: resolvedRole,
    restaurantId: chosenMembership?.restaurant_id || profile?.default_restaurant_id || null,
    restaurantSlug: chosenMembership?.restaurants?.slug || 'aura-dining',
    restaurantName: chosenMembership?.restaurants?.name || 'RestaurantOS Venue',
    restaurantLogoUrl: chosenMembership?.restaurants?.logo_url || null,
    memberships: activeList.map((m) => ({
      restaurantId: m.restaurant_id,
      role: m.role,
      name: m.restaurants?.name || 'Venue',
      slug: m.restaurants?.slug || '',
    })),
    avatar: getInitials(fullName),
    isSupabaseUser: true,
  };
};

export const authService = {
  isCloudAuth: () => isSupabaseConfigured,

  // Synchronous reader used in demo mode initializers
  getCurrentSession: () => {
    if (isSupabaseConfigured) {
      return null; // Resolved asynchronously from Supabase session
    }
    try {
      const data = localStorage.getItem(AUTH_STORAGE_KEY);
      return data ? JSON.parse(data) : DEMO_USERS.owner;
    } catch {
      return DEMO_USERS.owner;
    }
  },

  restoreSession: async () => {
    if (!isSupabaseConfigured || !supabase) {
      return authService.getCurrentSession();
    }
    const { data, error } = await supabase.auth.getSession();
    if (error || !data?.session?.user) {
      return null;
    }
    return hydrateSupabaseUser(data.session.user);
  },

  onAuthStateChange: (callback) => {
    if (!isSupabaseConfigured || !supabase) {
      return () => {};
    }
    const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        callback({ event, user: session?.user ? await hydrateSupabaseUser(session.user) : null });
        return;
      }
      if (!session?.user) {
        callback({ event, user: null });
        return;
      }
      try {
        const hydrated = await hydrateSupabaseUser(session.user);
        callback({ event, user: hydrated });
      } catch (err) {
        console.error('[authService] Failed hydrating session user:', err);
        callback({ event, user: null });
      }
    });
    return () => data.subscription?.unsubscribe();
  },

  login: async ({ email, password, role = 'owner' }) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        throw new Error(error.message || 'Invalid email or password.');
      }
      const hydrated = await hydrateSupabaseUser(data.user);
      return { user: hydrated };
    }

    // Local Demo Mode fallback
    await new Promise((r) => setTimeout(r, 350));
    const matchedDemo =
      Object.values(DEMO_USERS).find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ||
      DEMO_USERS[role];

    const user = matchedDemo || {
      id: `USR-${Date.now()}`,
      name: email.split('@')[0],
      email: email.trim(),
      role: 'owner',
      restaurantId: 'demo-aura-dining',
      restaurantSlug: 'aura-dining',
      restaurantName: 'AURA Dining & Lounge',
      avatar: getInitials(email),
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    return { user };
  },

  register: async ({ restaurantName, ownerName, email, password, cuisineType }) => {
    if (isSupabaseConfigured && supabase) {
      const slug = toSlug(restaurantName);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            full_name: ownerName.trim(),
            role: 'owner',
          },
        },
      });

      if (error) {
        throw new Error(error.message || 'Registration failed.');
      }

      if (data.session?.user) {
        const { error: rpcError } = await supabase.rpc('onboard_new_restaurant', {
          p_restaurant_name: restaurantName.trim(),
          p_slug: slug,
          p_owner_name: ownerName.trim(),
          p_cuisine: cuisineType || 'Modern Gastronomy',
        });
        if (rpcError) {
          throw new Error(rpcError.message || 'Account created, but restaurant setup failed.');
        }
        const hydrated = await hydrateSupabaseUser(data.session.user);
        return { user: hydrated, requiresEmailVerification: false };
      }

      // Email verification required by Supabase project settings
      localStorage.setItem(
        PENDING_ONBOARDING_KEY,
        JSON.stringify({ restaurantName, ownerName, cuisineType, slug })
      );
      return { user: null, requiresEmailVerification: true, email: email.trim() };
    }

    // Local Demo Mode fallback
    await new Promise((r) => setTimeout(r, 450));
    const user = {
      id: `USR-${Date.now()}`,
      name: ownerName,
      email: email.trim(),
      role: 'owner',
      restaurantId: 'demo-aura-dining',
      restaurantSlug: 'aura-dining',
      restaurantName,
      cuisineType: cuisineType || 'Modern Gastronomy',
      avatar: getInitials(ownerName),
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    return { user, requiresEmailVerification: false };
  },

  requestPasswordReset: async (email) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        throw new Error(error.message || 'Could not dispatch password reset email.');
      }
      return { ok: true, mode: 'supabase' };
    }
    await new Promise((r) => setTimeout(r, 300));
    return { ok: true, mode: 'demo' };
  },

  updatePassword: async (newPassword) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        throw new Error(error.message || 'Could not update password.');
      }
      return { ok: true, mode: 'supabase' };
    }
    await new Promise((r) => setTimeout(r, 300));
    return { ok: true, mode: 'demo' };
  },

  switchRestaurant: async (restaurantId) => {
    localStorage.setItem(ACTIVE_RESTAURANT_KEY, restaurantId);
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        return hydrateSupabaseUser(data.user);
      }
    }
    return authService.getCurrentSession();
  },

  logout: async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(ACTIVE_RESTAURANT_KEY);
  },

  getDemoUsers: () => DEMO_USERS,
};
