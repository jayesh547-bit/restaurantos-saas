import { INITIAL_CUSTOMERS } from '../data/mockData';
import { storageClient, STORAGE_KEYS } from './storageClient';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const DEFAULT_CUST_BY_ID = Object.fromEntries(INITIAL_CUSTOMERS.map((c) => [c.id, c]));

const normalizeCustomer = (cust) => {
  const seed = DEFAULT_CUST_BY_ID[cust.id];
  return {
    ...cust,
    lastOrderId: cust.lastOrderId || seed?.lastOrderId || '—',
    lastOrderDate: cust.lastOrderDate || seed?.lastOrderDate || null,
    lastOrderAmount:
      cust.lastOrderAmount !== undefined ? cust.lastOrderAmount : seed?.lastOrderAmount ?? 0,
    notes: cust.notes !== undefined ? cust.notes : seed?.notes ?? '',
  };
};

const mapDbCustomer = (row) =>
  normalizeCustomer({
    id: row.id,
    restaurantId: row.restaurant_id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    totalOrders: Number(row.total_orders || 0),
    totalSpend: Number(row.total_spend || 0),
    lastVisit: row.last_order_at ? new Date(row.last_order_at).toLocaleDateString() : 'Recent',
    lastOrderId: row.last_order_code || '—',
    lastOrderDate: row.last_order_at,
    lastOrderAmount: Number(row.last_order_amount || 0),
    tier: row.tier || 'Regular',
    favoriteDish: row.favorite_dish || 'Chef Selection',
    dietaryPreference: row.dietary_preference || 'Standard',
    status: row.status || 'active',
    notes: row.notes || '',
  });

export const customerService = {
  getAll: () => {
    const list = storageClient.read(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    return Array.isArray(list) ? list.map(normalizeCustomer) : INITIAL_CUSTOMERS;
  },

  saveAll: (customers) => {
    storageClient.write(STORAGE_KEYS.CUSTOMERS, customers);
    return customers;
  },

  fetchRemoteCustomers: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('total_spend', { ascending: false });

    if (error) throw new Error(error.message || 'Failed loading customer CRM.');
    return (data || []).map(mapDbCustomer);
  },

  createRemoteCustomer: async (restaurantId, data) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data: created, error } = await supabase
      .from('customers')
      .insert({
        restaurant_id: restaurantId,
        name: data.name,
        phone: data.phone,
        email: data.email || '',
        tier: data.tier || 'New Guest',
        total_orders: Number(data.totalOrders || 0),
        total_spend: Number(data.totalSpend || 0),
        dietary_preference: data.dietaryPreference || 'Standard',
        favorite_dish: data.favoriteDish || 'Chef Selection',
        notes: data.notes || '',
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed creating customer profile.');
    return mapDbCustomer(created);
  },

  updateRemoteCustomer: async (restaurantId, updatedCustomer) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('customers')
      .update({
        name: updatedCustomer.name,
        phone: updatedCustomer.phone,
        email: updatedCustomer.email || '',
        tier: updatedCustomer.tier || 'Regular',
        dietary_preference: updatedCustomer.dietaryPreference || 'Standard',
        notes: updatedCustomer.notes || '',
      })
      .eq('id', updatedCustomer.id)
      .eq('restaurant_id', restaurantId)
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed updating customer profile.');
    return mapDbCustomer(data);
  },

  createCustomer: (currentCustomers, data) => {
    const created = {
      id: `CUST-${String(currentCustomers.length + 1).padStart(3, '0')}`,
      name: data.name,
      phone: data.phone,
      email: data.email || '',
      totalOrders: Number(data.totalOrders || 0),
      totalSpend: Number(data.totalSpend || 0),
      lastVisit: data.lastVisit || 'Today',
      lastOrderId: data.lastOrderId || '—',
      lastOrderDate: data.lastOrderDate || new Date().toISOString(),
      lastOrderAmount: Number(data.lastOrderAmount || 0),
      tier: data.tier || 'New Guest',
      favoriteDish: data.favoriteDish || 'Chef Selection',
      dietaryPreference: data.dietaryPreference || 'Standard',
      status: 'active',
      notes: data.notes || '',
    };
    const updated = [created, ...currentCustomers];
    storageClient.write(STORAGE_KEYS.CUSTOMERS, updated);
    return { customer: created, customers: updated };
  },

  upsertFromOrder: (currentCustomers, order, favoriteDish) => {
    const existing = currentCustomers.find(
      (c) =>
        (order.customerPhone && c.phone === order.customerPhone) ||
        c.name.toLowerCase() === order.customerName.toLowerCase()
    );

    let updated;
    if (existing) {
      updated = currentCustomers.map((c) =>
        c.id === existing.id
          ? {
              ...c,
              totalOrders: c.totalOrders + 1,
              totalSpend: parseFloat((c.totalSpend + order.total).toFixed(2)),
              lastVisit: 'Today',
              lastOrderId: order.id,
              lastOrderDate: order.createdAt,
              lastOrderAmount: order.total,
            }
          : c
      );
    } else {
      const created = {
        id: `CUST-${String(currentCustomers.length + 1).padStart(3, '0')}`,
        name: order.customerName,
        phone: order.customerPhone,
        email: order.customerEmail,
        totalOrders: 1,
        totalSpend: order.total,
        lastVisit: 'Today',
        lastOrderId: order.id,
        lastOrderDate: order.createdAt,
        lastOrderAmount: order.total,
        tier: 'New Guest',
        favoriteDish: favoriteDish || 'Gourmet Selection',
        dietaryPreference: 'Standard',
        status: 'active',
        notes: '',
      };
      updated = [created, ...currentCustomers];
    }

    storageClient.write(STORAGE_KEYS.CUSTOMERS, updated);
    return updated;
  },

  updateCustomer: (currentCustomers, updatedCustomer) => {
    const updated = currentCustomers.map((c) =>
      c.id === updatedCustomer.id ? { ...c, ...updatedCustomer } : c
    );
    storageClient.write(STORAGE_KEYS.CUSTOMERS, updated);
    return updated;
  },

  getCustomerOrders: (customer, orders) => {
    if (!customer) return [];
    return orders.filter(
      (o) =>
        o.customerName.toLowerCase() === customer.name.toLowerCase() ||
        (customer.phone && o.customerPhone === customer.phone) ||
        (customer.email && o.customerEmail && o.customerEmail.toLowerCase() === customer.email.toLowerCase())
    );
  },

  reset: () => {
    storageClient.write(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    return INITIAL_CUSTOMERS;
  },
};
