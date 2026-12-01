// Centralized Restaurant Branding, Tables & Storefront Service (Demo + Supabase Cloud)
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const RESTAURANTS_BY_SLUG = {
  'aura-dining': {
    id: 'demo-aura-dining',
    slug: 'aura-dining',
    name: 'AURA Dining & Lounge',
    monogram: 'AD',
    tagline: 'Modern Gastronomy & Wood-Fired Culinary Craft',
    description:
      'Artisanal 48-hour fermented sourdough pizzas, dry-aged wagyu cuts, handcrafted pastas, and botanical zero-proof pairings crafted tableside.',
    cuisine: 'Modern European • Artisanal Grill',
    logoUrl: null,
    rating: 4.9,
    reviewCount: 1420,
    address: '450 Grand Culinary Ave, Suite 100, San Francisco',
    phone: '+1 (555) 880-9210',
    email: 'concierge@auradining.com',
    openingHours: [
      { day: 'Mon – Thu', hours: '11:30 AM – 10:30 PM' },
      { day: 'Fri – Sun', hours: '11:00 AM – 11:45 PM' },
    ],
    todayHours: '11:00 AM – 11:30 PM',
    isOpenNow: true,
    estimatedPrepRange: '15–20 mins',
    wifiName: 'AURA_GUEST_5G',
    features: ['QR Table Ordering', 'Dine-In & Takeaway', 'Allergen Friendly'],
    currency: 'USD',
    currencySymbol: '$',
    taxRate: 5.0,
    serviceChargeRate: 5.0,
    enableAudioAlerts: true,
    autoAcceptOrders: false,
  },
};

const CUSTOMIZATION_ADDONS = [
  { id: 'addon-truffle', name: 'Black Winter Truffle Drizzle', price: 3.5 },
  { id: 'addon-parmigiano', name: '24-Month Aged Parmigiano Shavings', price: 2.5 },
  { id: 'addon-honey', name: 'Calabrian Hot Honey Glaze', price: 1.75 },
  { id: 'addon-gf', name: 'Gluten-Free Artisanal Prep', price: 3.0 },
];

const buildMonogram = (name = 'RestaurantOS') =>
  name
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'RS';

const mapDbRestaurant = (row) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  monogram: buildMonogram(row.name),
  tagline: row.tagline || '',
  description: row.description || '',
  cuisine: row.cuisine || 'Modern Gastronomy',
  logoUrl: row.logo_url || null,
  rating: 4.9,
  reviewCount: 1420,
  address: row.address || '',
  phone: row.phone || '',
  email: row.email || '',
  openingHours: Array.isArray(row.opening_hours)
    ? row.opening_hours
    : RESTAURANTS_BY_SLUG['aura-dining'].openingHours,
  todayHours: row.today_hours || '11:00 AM – 11:30 PM',
  isOpenNow: Boolean(row.is_active),
  estimatedPrepRange: '15–20 mins',
  wifiName: row.wifi_name || '',
  features: ['QR Table Ordering', 'Dine-In & Takeaway', 'Allergen Friendly'],
  currency: row.currency || 'USD',
  currencySymbol: row.currency_symbol || '$',
  taxRate: Number(row.tax_percentage ?? 5),
  serviceChargeRate: Number(row.service_charge_percentage ?? 5),
  enableAudioAlerts: row.enable_audio_alerts !== undefined ? row.enable_audio_alerts : true,
  autoAcceptOrders: Boolean(row.auto_accept_orders),
});

export const restaurantService = {
  getBySlug: (slug = 'aura-dining') => {
    const normalized = (slug || 'aura-dining').toLowerCase().trim();
    if (RESTAURANTS_BY_SLUG[normalized]) {
      return RESTAURANTS_BY_SLUG[normalized];
    }
    const formattedName = normalized
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return {
      ...RESTAURANTS_BY_SLUG['aura-dining'],
      id: `demo-${normalized}`,
      slug: normalized,
      name: formattedName,
      monogram: buildMonogram(formattedName),
    };
  },

  fetchBySlug: async (slug = 'aura-dining') => {
    const normalized = (slug || 'aura-dining').toLowerCase().trim();
    if (!isSupabaseConfigured || !supabase) {
      return restaurantService.getBySlug(normalized);
    }
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('slug', normalized)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw new Error(error.message || 'Failed loading restaurant storefront.');
    return data ? mapDbRestaurant(data) : null;
  },

  fetchById: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('id', restaurantId)
      .maybeSingle();

    if (error) throw new Error(error.message || 'Failed loading restaurant profile.');
    return data ? mapDbRestaurant(data) : null;
  },

  updateRemoteSettings: async (restaurantId, patch) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const dbPatch = {};
    if (patch.restaurantName !== undefined) dbPatch.name = patch.restaurantName;
    if (patch.tagline !== undefined) dbPatch.tagline = patch.tagline;
    if (patch.description !== undefined) dbPatch.description = patch.description;
    if (patch.logoUrl !== undefined) dbPatch.logo_url = patch.logoUrl;
    if (patch.currency !== undefined) dbPatch.currency = patch.currency;
    if (patch.currencySymbol !== undefined) dbPatch.currency_symbol = patch.currencySymbol;
    if (patch.taxRate !== undefined) dbPatch.tax_percentage = Number(patch.taxRate);
    if (patch.serviceChargeRate !== undefined) {
      dbPatch.service_charge_percentage = Number(patch.serviceChargeRate);
    }
    if (patch.enableAudioAlerts !== undefined) {
      dbPatch.enable_audio_alerts = Boolean(patch.enableAudioAlerts);
    }
    if (patch.autoAcceptOrders !== undefined) {
      dbPatch.auto_accept_orders = Boolean(patch.autoAcceptOrders);
    }

    const { data, error } = await supabase
      .from('restaurants')
      .update(dbPatch)
      .eq('id', restaurantId)
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed updating restaurant settings.');
    return mapDbRestaurant(data);
  },

  fetchTables: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('restaurant_tables')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('table_number', { ascending: true });

    if (error) throw new Error(error.message || 'Failed loading restaurant tables.');
    return (data || []).map((t) => ({
      id: t.id,
      number: t.table_number,
      capacity: t.capacity,
      zone: t.zone,
      status: t.status,
      currentOrderId: t.current_order_id,
      qrToken: t.qr_code_token,
    }));
  },

  updateRemoteTableStatus: async (restaurantId, tableId, status, currentOrderDbId = null) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('restaurant_tables')
      .update({
        status,
        current_order_id: status === 'occupied' ? currentOrderDbId : null,
      })
      .eq('id', tableId)
      .eq('restaurant_id', restaurantId)
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed updating table status.');
    return data;
  },

  getCustomizationAddons: () => CUSTOMIZATION_ADDONS,

  validatePromoCode: (code, subtotal) => {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) {
      return { valid: false, discount: 0, code: '', message: 'Enter a promo code' };
    }
    if (clean === 'AURA10') {
      const discount = parseFloat((subtotal * 0.1).toFixed(2));
      return {
        valid: true,
        discount,
        code: 'AURA10',
        label: '10% Off Dining Welcome',
        message: 'Promo AURA10 applied: 10% off!',
      };
    }
    if (clean === 'VIP5') {
      const discount = Math.min(subtotal, 5.0);
      return {
        valid: true,
        discount: parseFloat(discount.toFixed(2)),
        code: 'VIP5',
        label: '$5 VIP Reward',
        message: 'Promo VIP5 applied: $5.00 off!',
      };
    }
    return {
      valid: false,
      discount: 0,
      code: '',
      message: 'Invalid voucher code. Try AURA10 or VIP5.',
    };
  },
};
