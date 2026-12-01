// RestaurantOS Route Constants

export const ROUTES = {
  // Auth
  LOGIN: '/login',
  REGISTER: '/register',
  RESET_PASSWORD: '/reset-password',

  // Dashboard Shell & Sub-routes
  DASHBOARD: '/dashboard',
  ORDERS: '/dashboard/orders',
  MENU: '/dashboard/menu',
  DASHBOARD_KITCHEN: '/dashboard/kitchen',
  CUSTOMERS: '/dashboard/customers',
  PAYMENTS: '/dashboard/payments',
  ANALYTICS: '/dashboard/analytics',
  STAFF: '/dashboard/staff',
  AUTOMATION: '/dashboard/automation',
  SETTINGS: '/dashboard/settings',

  // Public Guest & Operations
  ORDER: '/order/:restaurantSlug',
  TRACK: '/track/:orderId',
  KITCHEN: '/kitchen',

  // Helper creators
  getOrderUrl: (slug = 'aura-dining') => `/order/${slug}`,
  getTrackUrl: (orderId = 'ORD-9423') => `/track/${orderId}`,
};
