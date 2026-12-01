// Centralized persistence client abstraction (Demo LocalStorage / Supabase-ready adapter for Phase 5)
import { isSupabaseConfigured } from '../lib/supabase';

export const STORAGE_KEYS = {
  ORDERS: 'aura_orders_v1',
  MENU: 'aura_menu_v1',
  TABLES: 'aura_tables_v1',
  CUSTOMERS: 'aura_customers_v1',
  STAFF: 'aura_staff_v1',
  TRANSACTIONS: 'aura_transactions_v1',
  AI_INSIGHTS: 'aura_ai_insights_v1',
  SETTINGS: 'aura_settings_v1',
};

export const storageClient = {
  isCloudMode: () => isSupabaseConfigured,

  read: (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.error(`[storageClient] Failed reading key "${key}":`, err);
      return fallback;
    }
  },

  write: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error(`[storageClient] Failed writing key "${key}":`, err);
    }
  },

  remove: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      console.error(`[storageClient] Failed removing key "${key}":`, err);
    }
  },
};

