// Centralized Order Subscription Service
// Supports Supabase Realtime PostgreSQL channels when credentials exist,
// and falls back to same-origin BroadcastChannel + localStorage events in demo mode.

import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { STORAGE_KEYS } from './storageClient';
import { orderService } from './orderService';

const CHANNEL_NAME = 'aura_restaurant_sync_bus';
const inMemoryListeners = new Set();

let sharedBroadcastChannel = null;
const getBroadcastChannel = () => {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return null;
  if (!sharedBroadcastChannel) {
    sharedBroadcastChannel = new BroadcastChannel(CHANNEL_NAME);
  }
  return sharedBroadcastChannel;
};

export const orderSubscriptionService = {
  getSyncInfo: () => {
    if (isSupabaseConfigured && supabase) {
      return {
        mode: 'supabase-realtime',
        isRealtimeBackend: true,
        label: 'Supabase Realtime Live',
        transport: 'PostgreSQL Realtime Subscriptions',
      };
    }
    return {
      mode: 'demo-local',
      isRealtimeBackend: false,
      label: 'Demo Sync · Local Browser Tabs',
      transport: 'BroadcastChannel + localStorage',
    };
  },

  getSnapshot: () => orderService.getAll(),

  publish: (type, payload = {}) => {
    const event = {
      type,
      payload,
      emittedAt: new Date().toISOString(),
      sourceMode: isSupabaseConfigured ? 'cloud' : 'demo-local',
    };

    inMemoryListeners.forEach((listener) => {
      try {
        listener(event, { origin: 'local' });
      } catch (err) {
        console.error('[orderSubscriptionService] Listener error:', err);
      }
    });

    const channel = getBroadcastChannel();
    if (channel) {
      try {
        channel.postMessage(event);
      } catch (err) {
        console.error('[orderSubscriptionService] Broadcast failed:', err);
      }
    }
  },

  subscribe: (onEvent) => {
    if (typeof onEvent !== 'function') return () => {};
    inMemoryListeners.add(onEvent);

    const channel =
      typeof window !== 'undefined' && 'BroadcastChannel' in window
        ? new BroadcastChannel(CHANNEL_NAME)
        : null;

    if (channel) {
      channel.onmessage = (msg) => {
        if (msg?.data?.type) {
          onEvent(msg.data, { origin: 'broadcast-tab' });
        }
      };
    }

    const handleStorageChange = (e) => {
      if (e.key === STORAGE_KEYS.ORDERS && e.newValue) {
        onEvent(
          {
            type: 'ORDERS_SNAPSHOT_SYNC',
            payload: { orders: orderService.getAll() },
            emittedAt: new Date().toISOString(),
          },
          { origin: 'storage-tab' }
        );
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageChange);
    }

    return () => {
      inMemoryListeners.delete(onEvent);
      if (channel) channel.close();
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageChange);
      }
    };
  },

  subscribeRestaurantRealtime: ({ restaurantId, onOrdersChange, onNotification }) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) {
      return () => {};
    }

    const channel = supabase
      .channel(`restaurant-live-${restaurantId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${restaurantId}`,
        },
        (payload) => {
          onOrdersChange?.(payload);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `restaurant_id=eq.${restaurantId}`,
        },
        (payload) => {
          onNotification?.(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeSingleOrderRealtime: ({ orderDbId, onOrderUpdated }) => {
    if (!isSupabaseConfigured || !supabase || !orderDbId) {
      return () => {};
    }

    const channel = supabase
      .channel(`order-track-${orderDbId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderDbId}`,
        },
        (payload) => {
          onOrderUpdated?.(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
