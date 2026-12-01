import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  INITIAL_TABLES,
  INITIAL_CATEGORIES,
  INITIAL_AI_INSIGHTS,
  INITIAL_ANALYTICS,
  INITIAL_SOCIAL_CAMPAIGNS,
} from '../data/mockData';
import { playKitchenChime } from '../lib/utils';
import { isSupabaseConfigured } from '../lib/supabase';
import { storageClient, STORAGE_KEYS } from '../services/storageClient';
import { menuService } from '../services/menuService';
import { orderService } from '../services/orderService';
import { orderSubscriptionService } from '../services/orderSubscriptionService';
import { customerService } from '../services/customerService';
import { staffService } from '../services/staffService';
import { paymentService } from '../services/paymentService';
import { analyticsService } from '../services/analyticsService';
import { restaurantService } from '../services/restaurantService';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from './AuthContext';

const RestaurantContext = createContext(null);

export const RestaurantProvider = ({ children }) => {
  const { user, restaurantId: authRestaurantId, normalizedRole, isCloudAuth } = useAuth();

  // Tenant resolution (authenticated admin/kitchen vs public customer storefront)
  const [publicRestaurantId, setPublicRestaurantId] = useState(null);
  const [storefrontRestaurant, setStorefrontRestaurant] = useState(null);
  const [storefrontLoading, setStorefrontLoading] = useState(false);
  const [storefrontError, setStorefrontError] = useState(null);

  const activeRestaurantId = authRestaurantId || publicRestaurantId || null;

  // Hydration loading & error states for Supabase queries
  const [isHydratingData, setIsHydratingData] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [syncNonce, setSyncNonce] = useState(0);

  // Core States (seeded from demo localStorage when Supabase credentials are not configured)
  const [orders, setOrders] = useState(() => (isCloudAuth ? [] : orderService.getAll()));
  const [menuItems, setMenuItems] = useState(() => (isCloudAuth ? [] : menuService.getAll()));
  const [categories, setCategories] = useState(() => INITIAL_CATEGORIES);
  const [tables, setTables] = useState(() =>
    isCloudAuth ? [] : storageClient.read(STORAGE_KEYS.TABLES, INITIAL_TABLES)
  );
  const [customers, setCustomers] = useState(() => (isCloudAuth ? [] : customerService.getAll()));
  const [staff, setStaff] = useState(() => (isCloudAuth ? [] : staffService.getAll()));
  const [transactions, setTransactions] = useState(() =>
    isCloudAuth ? [] : paymentService.getAll()
  );
  const [inventory, setInventory] = useState(() =>
    isCloudAuth ? [] : inventoryService.getAll()
  );
  const [aiInsights, setAiInsights] = useState(() =>
    storageClient.read(STORAGE_KEYS.AI_INSIGHTS, INITIAL_AI_INSIGHTS)
  );
  const [settings, setSettingsState] = useState(() => analyticsService.getSettings());

  // Customer Cart & Promo state (Persisted to localStorage)
  const [cart, setCart] = useState(() => storageClient.read('aura_customer_cart', []));
  const [appliedPromo, setAppliedPromo] = useState(() => storageClient.read('aura_customer_promo', null));
  const [activeTableNumber, setActiveTableNumber] = useState(
    () => localStorage.getItem('aura_active_table') || '03'
  );
  const [diningMode, setDiningMode] = useState('dine-in');
  const [notifications, setNotifications] = useState([]);
  const [activeCustomerOrderId, setActiveCustomerOrderId] = useState(
    () => localStorage.getItem('aura_tracked_order_id') || (isCloudAuth ? '' : 'ORD-9423')
  );

  const ordersRef = useRef(orders);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const transactionsRef = useRef(transactions);
  useEffect(() => {
    transactionsRef.current = transactions;
  }, [transactions]);

  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addNotification = useCallback((title, message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setNotifications((prev) => [{ id, title, message, type, time: new Date() }, ...prev.slice(0, 9)]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 6000);
  }, []);

  // Load Storefront Info & Menu by Slug (Public Customer Ordering Route)
  const loadStorefrontBySlug = useCallback(async (slug = 'aura-dining') => {
    if (!isSupabaseConfigured) {
      const demoStore = restaurantService.getBySlug(slug);
      setStorefrontRestaurant(demoStore);
      setStorefrontError(null);
      return demoStore;
    }

    setStorefrontLoading(true);
    setStorefrontError(null);
    try {
      const store = await restaurantService.fetchBySlug(slug);
      if (!store) {
        setStorefrontRestaurant(null);
        setStorefrontError(`Restaurant "${slug}" was not found or is currently inactive.`);
        return null;
      }

      setStorefrontRestaurant(store);
      setPublicRestaurantId(store.id);
      setSettingsState((prev) => ({
        ...prev,
        restaurantName: store.name,
        tagline: store.tagline,
        logoUrl: store.logoUrl,
        currency: store.currency,
        currencySymbol: store.currencySymbol,
        taxRate: store.taxRate,
        serviceChargeRate: store.serviceChargeRate,
        enableAudioAlerts: store.enableAudioAlerts,
        autoAcceptOrders: store.autoAcceptOrders,
      }));

      const [menuRes, remoteTables] = await Promise.all([
        menuService.fetchRemoteMenu(store.id),
        restaurantService.fetchTables(store.id),
      ]);
      if (menuRes) {
        setMenuItems(menuRes.items);
        if (menuRes.categories.length > 1) setCategories(menuRes.categories);
      }
      if (remoteTables) setTables(remoteTables);
      return store;
    } catch (err) {
      setStorefrontError(err?.message || 'Unable to load restaurant menu from Supabase.');
      return null;
    } finally {
      setStorefrontLoading(false);
    }
  }, []);

  // Hydrate Authenticated Tenant Workspace from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !authRestaurantId || !user) return;

    let cancelled = false;
    const isAdminOrOwner = normalizedRole === 'owner' || normalizedRole === 'admin';

    const hydrate = async () => {
      setIsHydratingData(true);
      setDataError(null);
      try {
        const [store, menuRes, remoteTables, remoteOrders, remoteInventory] = await Promise.all([
          restaurantService.fetchById(authRestaurantId),
          menuService.fetchRemoteMenu(authRestaurantId),
          restaurantService.fetchTables(authRestaurantId),
          orderService.fetchRemoteOrders(authRestaurantId),
          inventoryService.fetchRemoteInventory(authRestaurantId),
        ]);

        if (cancelled) return;

        if (store) {
          setSettingsState((prev) => ({
            ...prev,
            restaurantName: store.name,
            tagline: store.tagline,
            logoUrl: store.logoUrl,
            currency: store.currency,
            currencySymbol: store.currencySymbol,
            taxRate: store.taxRate,
            serviceChargeRate: store.serviceChargeRate,
            enableAudioAlerts: store.enableAudioAlerts,
            autoAcceptOrders: store.autoAcceptOrders,
          }));
        }
        if (menuRes) {
          setMenuItems(menuRes.items);
          if (menuRes.categories.length > 1) setCategories(menuRes.categories);
        }
        if (remoteTables) setTables(remoteTables);
        if (remoteOrders) setOrders(remoteOrders);
        if (remoteInventory) setInventory(remoteInventory);

        if (isAdminOrOwner) {
          const [remoteCustomers, remoteStaff, remotePayments] = await Promise.all([
            customerService.fetchRemoteCustomers(authRestaurantId),
            staffService.fetchRemoteStaff(authRestaurantId),
            paymentService.fetchRemotePayments(authRestaurantId),
          ]);
          if (cancelled) return;
          if (remoteCustomers) setCustomers(remoteCustomers);
          if (remoteStaff) setStaff(remoteStaff);
          if (remotePayments) setTransactions(remotePayments);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('[RestaurantContext] Cloud hydration error:', err);
          setDataError(err?.message || 'Failed loading live restaurant workspace data.');
        }
      } finally {
        if (!cancelled) setIsHydratingData(false);
      }
    };

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [authRestaurantId, user, normalizedRole, syncNonce]);

  // Clear tenant workspace on logout in cloud mode
  useEffect(() => {
    if (isCloudAuth && !user) {
      setOrders([]);
      setCustomers([]);
      setStaff([]);
      setTransactions([]);
      setInventory([]);
    }
  }, [isCloudAuth, user]);

  const retryCloudSync = useCallback(() => {
    setSyncNonce((n) => n + 1);
  }, []);

  // Real-time Subscription Hub:
  // Uses Supabase Realtime when configured, and local BroadcastChannel + storage in demo mode.
  useEffect(() => {
    if (isSupabaseConfigured) {
      if (!activeRestaurantId) return;
      const unsubscribeRealtime = orderSubscriptionService.subscribeRestaurantRealtime({
        restaurantId: activeRestaurantId,
        onOrdersChange: async (payload) => {
          try {
            if (user) {
              const refreshed = await orderService.fetchRemoteOrders(activeRestaurantId);
              if (refreshed) setOrders(refreshed);
            }
            if (payload?.eventType === 'INSERT') {
              if (settings.enableAudioAlerts) playKitchenChime('new_order');
              addNotification(
                'Live Order Received',
                `Order #${payload.new?.order_code || ''} synced via Supabase Realtime.`,
                'success'
              );
            }
          } catch (err) {
            console.warn('[RestaurantContext] Realtime refresh failed:', err);
          }
        },
        onNotification: (notif) => {
          if (notif?.title && notif?.message && notif.type !== 'order_placed') {
            addNotification(notif.title, notif.message, 'info');
          }
        },
      });
      return unsubscribeRealtime;
    }

    const unsubscribeLocal = orderSubscriptionService.subscribe((event, meta) => {
      const { type, payload } = event || {};
      if (!type || meta?.origin === 'local') return;

      if (type === 'ORDER_CREATED' && payload?.order) {
        setOrders((prev) => [payload.order, ...prev.filter((o) => o.id !== payload.order.id)]);
        if (payload.transaction) {
          setTransactions((prev) => [
            payload.transaction,
            ...prev.filter((t) => t.id !== payload.transaction.id),
          ]);
        }
        if (settings.enableAudioAlerts) playKitchenChime('new_order');
        addNotification(
          'New Order Received!',
          `Order #${payload.order.id} from ${payload.order.customerName} ($${payload.order.total.toFixed(2)})`,
          'success'
        );
      } else if (type === 'ORDER_STATUS_CHANGED' && payload?.orderId) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === payload.orderId ? payload.order || { ...o, orderStatus: payload.newStatus } : o
          )
        );
        if (payload.newStatus === 'ready' && settings.enableAudioAlerts) playKitchenChime('ready');
        addNotification(
          'Order Status Updated',
          `Order #${payload.orderId} is now ${payload.newStatus?.toUpperCase()}`,
          'info'
        );
      } else if (type === 'ORDER_PRIORITY_CHANGED' && payload?.orderId) {
        setOrders((prev) =>
          prev.map((o) => (o.id === payload.orderId ? { ...o, priority: payload.priority } : o))
        );
      } else if (type === 'ORDER_NOTES_UPDATED' && payload?.orderId) {
        setOrders((prev) =>
          prev.map((o) => (o.id === payload.orderId ? { ...o, kitchenNotes: payload.kitchenNotes } : o))
        );
      } else if (type === 'ORDERS_SNAPSHOT_SYNC' && Array.isArray(payload?.orders)) {
        setOrders(payload.orders);
      }
    });

    return unsubscribeLocal;
  }, [activeRestaurantId, user, settings.enableAudioAlerts, addNotification]);

  // Persist local demo state only when NOT in cloud mode
  useEffect(() => {
    if (!isCloudAuth) orderService.saveAll(orders);
  }, [orders, isCloudAuth]);
  useEffect(() => {
    if (!isCloudAuth) menuService.saveAll(menuItems);
  }, [menuItems, isCloudAuth]);
  useEffect(() => {
    if (!isCloudAuth) storageClient.write(STORAGE_KEYS.TABLES, tables);
  }, [tables, isCloudAuth]);
  useEffect(() => {
    if (!isCloudAuth) customerService.saveAll(customers);
  }, [customers, isCloudAuth]);
  useEffect(() => {
    if (!isCloudAuth) storageClient.write(STORAGE_KEYS.STAFF, staff);
  }, [staff, isCloudAuth]);
  useEffect(() => {
    if (!isCloudAuth) storageClient.write(STORAGE_KEYS.TRANSACTIONS, transactions);
  }, [transactions, isCloudAuth]);
  useEffect(() => {
    storageClient.write(STORAGE_KEYS.AI_INSIGHTS, aiInsights);
  }, [aiInsights]);
  useEffect(() => {
    if (!isCloudAuth) analyticsService.saveSettings(settings);
  }, [settings, isCloudAuth]);
  useEffect(() => {
    storageClient.write('aura_customer_cart', cart);
  }, [cart]);
  useEffect(() => {
    storageClient.write('aura_customer_promo', appliedPromo);
  }, [appliedPromo]);
  useEffect(() => {
    localStorage.setItem('aura_active_table', activeTableNumber);
  }, [activeTableNumber]);
  useEffect(() => {
    if (activeCustomerOrderId) {
      localStorage.setItem('aura_tracked_order_id', activeCustomerOrderId);
    }
  }, [activeCustomerOrderId]);

  const setSettings = useCallback(
    (updater) => {
      setSettingsState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (isSupabaseConfigured && activeRestaurantId && user) {
          restaurantService.updateRemoteSettings(activeRestaurantId, next).catch((err) => {
            addNotification('Settings Sync Failed', err.message, 'warning');
          });
        }
        return next;
      });
    },
    [activeRestaurantId, user, addNotification]
  );

  // Cart Operations
  const addToCart = useCallback(
    (item, quantity = 1, specialInstructions = '', addons = []) => {
      const addonKey = addons.map((a) => a.id).sort().join(',');
      const cartKey = `${item.id}::${specialInstructions || ''}::${addonKey}`;
      const addonsTotal = addons.reduce((sum, a) => sum + (a.price || 0), 0);
      const unitPrice = parseFloat((item.price + addonsTotal).toFixed(2));

      setCart((prevCart) => {
        const existingIndex = prevCart.findIndex((i) => (i.cartKey || i.id) === cartKey);
        if (existingIndex > -1) {
          const updated = [...prevCart];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
          };
          return updated;
        }
        return [
          ...prevCart,
          {
            id: item.id,
            cartKey,
            name: item.name,
            basePrice: item.price,
            price: unitPrice,
            image: item.image,
            dietary: item.dietary,
            quantity,
            specialInstructions,
            addons,
          },
        ];
      });
      addNotification('Added to Order', `${quantity}x ${item.name} added to your cart`, 'success');
    },
    [addNotification]
  );

  const updateCartQuantity = useCallback((itemKeyOrId, newQuantity) => {
    setCart((prev) =>
      newQuantity <= 0
        ? prev.filter((i) => (i.cartKey || i.id) !== itemKeyOrId && i.id !== itemKeyOrId)
        : prev.map((i) =>
            (i.cartKey || i.id) === itemKeyOrId || i.id === itemKeyOrId
              ? { ...i, quantity: newQuantity }
              : i
          )
    );
  }, []);

  const removeFromCart = useCallback((itemKeyOrId) => {
    setCart((prev) =>
      prev.filter((i) => (i.cartKey || i.id) !== itemKeyOrId && i.id !== itemKeyOrId)
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
  }, []);

  const cartSubtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const applyPromoCode = useCallback(
    (code) => {
      const result = restaurantService.validatePromoCode(code, cartSubtotal);
      if (result.valid) {
        setAppliedPromo({
          code: result.code,
          discount: result.discount,
          label: result.label,
        });
      } else {
        setAppliedPromo(null);
      }
      return result;
    },
    [cartSubtotal]
  );

  const removePromoCode = useCallback(() => {
    setAppliedPromo(null);
  }, []);

  const activeDiscount = appliedPromo
    ? appliedPromo.code === 'AURA10'
      ? parseFloat((cartSubtotal * 0.1).toFixed(2))
      : Math.min(cartSubtotal, appliedPromo.discount || 0)
    : 0;

  // Order Placement (Supabase RPC when configured; localStorage in demo mode)
  const placeOrder = useCallback(
    async ({
      customerName,
      customerPhone,
      customerEmail,
      type = 'dine-in',
      tableNumber = activeTableNumber,
      paymentMethod = 'upi',
      kitchenNotes = '',
      pickupInstructions = '',
    }) => {
      if (cart.length === 0) return null;

      if (isSupabaseConfigured && activeRestaurantId) {
        const remoteOrder = await orderService.createRemoteOrder(activeRestaurantId, {
          customerName,
          customerPhone,
          customerEmail,
          type,
          tableNumber,
          paymentMethod,
          kitchenNotes,
          pickupInstructions,
          promoCode: appliedPromo?.code || '',
          cart,
        });
        setOrders((prev) => [remoteOrder, ...prev.filter((o) => o.id !== remoteOrder.id)]);
        clearCart();
        setActiveCustomerOrderId(remoteOrder.id);
        if (settings.enableAudioAlerts) playKitchenChime('new_order');
        addNotification(
          'Order Placed!',
          `Order #${remoteOrder.id} persisted to database.`,
          'success'
        );
        return remoteOrder;
      }

      const { newOrder } = orderService.createOrder(
        ordersRef.current,
        {
          customerName,
          customerPhone,
          customerEmail,
          type,
          tableNumber,
          paymentMethod,
          kitchenNotes,
          pickupInstructions,
          discount: activeDiscount,
          promoCode: appliedPromo?.code || '',
          cart,
        },
        settings
      );

      const { newTransaction } = paymentService.recordForOrder(transactionsRef.current, newOrder);
      setOrders((prev) => [newOrder, ...prev]);
      setTransactions((prev) => [newTransaction, ...prev]);

      if (type === 'dine-in' && tableNumber) {
        setTables((prev) =>
          prev.map((t) =>
            t.number === tableNumber ? { ...t, status: 'occupied', currentOrderId: newOrder.id } : t
          )
        );
      }

      setCustomers((prev) => customerService.upsertFromOrder(prev, newOrder, cart[0]?.name));
      clearCart();
      setActiveCustomerOrderId(newOrder.id);

      if (settings.enableAudioAlerts) playKitchenChime('new_order');
      orderSubscriptionService.publish('ORDER_CREATED', {
        order: newOrder,
        transaction: newTransaction,
      });

      addNotification('Demo Order Placed!', `Order #${newOrder.id} created in demo mode.`, 'success');
      return newOrder;
    },
    [
      cart,
      activeRestaurantId,
      activeTableNumber,
      activeDiscount,
      appliedPromo,
      settings,
      addNotification,
      clearCart,
    ]
  );

  const createDemoKitchenOrder = useCallback(async () => {
    const sampleDishes = menuItems.filter((m) => m.isAvailable !== false).slice(0, 2);
    if (sampleDishes.length === 0) return null;

    const demoGuests = [
      { name: 'Liam Harper', phone: '+1 (555) 210-4489', type: 'dine-in', tableNumber: '04', note: 'Nut allergy check please', priority: 'vip' },
      { name: 'Maya Kapoor', phone: '+1 (555) 398-7721', type: 'takeaway', tableNumber: null, pickup: 'Counter pickup in 15m', note: 'Extra hot chilies on side', priority: 'rush' },
      { name: 'Noah Bennett', phone: '+1 (555) 642-1190', type: 'dine-in', tableNumber: '08', note: 'Course dishes together', priority: 'normal' },
    ];
    const picked = demoGuests[Math.floor(Math.random() * demoGuests.length)];
    const cartSample = sampleDishes.map((dish, idx) => ({
      id: dish.id,
      name: dish.name,
      price: dish.price,
      quantity: idx === 0 ? 2 : 1,
      specialInstructions: idx === 0 ? 'Chef special garnish' : '',
      addons: [],
    }));

    if (isSupabaseConfigured && activeRestaurantId) {
      const created = await orderService.createRemoteOrder(activeRestaurantId, {
        customerName: picked.name,
        customerPhone: picked.phone,
        type: picked.type,
        tableNumber: picked.tableNumber,
        pickupInstructions: picked.pickup || '',
        paymentMethod: 'upi',
        kitchenNotes: picked.note,
        cart: cartSample,
      });
      setOrders((prev) => [created, ...prev.filter((o) => o.id !== created.id)]);
      return created;
    }

    const { newOrder } = orderService.createOrder(
      ordersRef.current,
      {
        customerName: picked.name,
        customerPhone: picked.phone,
        type: picked.type,
        tableNumber: picked.tableNumber,
        pickupInstructions: picked.pickup || '',
        paymentMethod: picked.type === 'takeaway' ? 'card' : 'upi',
        kitchenNotes: picked.note,
        priority: picked.priority,
        cart: cartSample,
      },
      { ...settings, autoAcceptOrders: false }
    );

    const { newTransaction } = paymentService.recordForOrder(transactionsRef.current, newOrder);
    setOrders((prev) => [newOrder, ...prev]);
    setTransactions((prev) => [newTransaction, ...prev]);

    if (newOrder.type === 'dine-in' && newOrder.tableNumber) {
      setTables((prev) =>
        prev.map((t) =>
          t.number === newOrder.tableNumber
            ? { ...t, status: 'occupied', currentOrderId: newOrder.id }
            : t
        )
      );
    }

    if (settings.enableAudioAlerts) playKitchenChime('new_order');
    orderSubscriptionService.publish('ORDER_CREATED', {
      order: newOrder,
      transaction: newTransaction,
    });
    addNotification(
      'Incoming Demo Ticket',
      `Order #${newOrder.id} (${newOrder.type === 'dine-in' ? `Table #${newOrder.tableNumber}` : 'Takeaway'}) arrived.`,
      'info'
    );
    return newOrder;
  }, [menuItems, activeRestaurantId, settings, addNotification]);

  const updateOrderStatus = useCallback(
    async (orderId, newStatus, kitchenNotes = null, actor = 'Admin Console', options = {}) => {
      const targetOrder = ordersRef.current.find((o) => o.id === orderId);

      if (isSupabaseConfigured && targetOrder?.dbId) {
        const res = await orderService.updateRemoteStatus(
          targetOrder,
          newStatus,
          kitchenNotes,
          actor,
          options
        );
        if (!res.ok) {
          addNotification('Transition Blocked', res.error, 'warning');
          return res;
        }
        setOrders((prev) => prev.map((o) => (o.id === orderId ? res.updatedOrder : o)));
        if (newStatus === 'ready' && settings.enableAudioAlerts) playKitchenChime('ready');
        addNotification(
          'Order Status Changed',
          `Order #${orderId} moved to ${newStatus.toUpperCase()}`,
          newStatus === 'cancelled' ? 'warning' : 'info'
        );
        return res;
      }

      const result = orderService.transitionStatus(
        ordersRef.current,
        orderId,
        newStatus,
        kitchenNotes,
        actor,
        options
      );

      if (!result.ok) {
        addNotification('Transition Blocked', result.error, 'warning');
        return result;
      }

      setOrders(result.orders);

      if (newStatus === 'completed' || newStatus === 'cancelled') {
        const updatedOrd = result.updatedOrder;
        if (updatedOrd?.tableNumber) {
          setTables((prev) =>
            prev.map((t) =>
              t.number === updatedOrd.tableNumber
                ? { ...t, status: 'available', currentOrderId: null }
                : t
            )
          );
        }
      }

      if (newStatus === 'ready' && settings.enableAudioAlerts) playKitchenChime('ready');

      orderSubscriptionService.publish('ORDER_STATUS_CHANGED', {
        orderId,
        newStatus,
        order: result.updatedOrder,
      });

      addNotification(
        'Order Status Changed',
        `Order #${orderId} moved to ${newStatus.toUpperCase()}`,
        newStatus === 'cancelled' ? 'warning' : 'info'
      );
      return result;
    },
    [settings.enableAudioAlerts, addNotification]
  );

  const updateOrderPriority = useCallback(
    async (orderId, priority) => {
      const target = ordersRef.current.find((o) => o.id === orderId);
      if (isSupabaseConfigured && target?.dbId) {
        try {
          const updatedOrd = await orderService.updateRemoteFields(target, { priority });
          setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrd : o)));
        } catch (err) {
          addNotification('Update Failed', err.message, 'warning');
          return;
        }
      } else {
        setOrders((prev) => orderService.updatePriority(prev, orderId, priority));
        orderSubscriptionService.publish('ORDER_PRIORITY_CHANGED', { orderId, priority });
      }
      addNotification('Ticket Priority Updated', `Order #${orderId} set to ${priority.toUpperCase()}.`, 'info');
    },
    [addNotification]
  );

  const updateOrderNotes = useCallback(
    async (orderId, kitchenNotes) => {
      const target = ordersRef.current.find((o) => o.id === orderId);
      if (isSupabaseConfigured && target?.dbId) {
        try {
          const updatedOrd = await orderService.updateRemoteFields(target, {
            kitchen_notes: kitchenNotes,
          });
          setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrd : o)));
        } catch (err) {
          addNotification('Note Save Failed', err.message, 'warning');
          return;
        }
      } else {
        setOrders((prev) => orderService.updateNotes(prev, orderId, kitchenNotes));
        orderSubscriptionService.publish('ORDER_NOTES_UPDATED', { orderId, kitchenNotes });
      }
      addNotification('Kitchen Note Saved', `Updated notes for Order #${orderId}.`, 'info');
    },
    [addNotification]
  );

  const updateOrderPaymentStatus = useCallback(
    async (orderId, paymentStatus) => {
      const target = ordersRef.current.find((o) => o.id === orderId);
      if (isSupabaseConfigured && target?.dbId) {
        try {
          const updatedOrd = await orderService.updateRemoteFields(target, {
            payment_status: paymentStatus,
          });
          setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrd : o)));
        } catch (err) {
          addNotification('Payment Update Failed', err.message, 'warning');
          return;
        }
      } else {
        setOrders((prev) => orderService.updatePaymentStatus(prev, orderId, paymentStatus));
      }
      addNotification(
        'Payment Status Updated',
        `Order #${orderId} payment marked ${paymentStatus.toUpperCase()}.`,
        'info'
      );
    },
    [addNotification]
  );

  // Menu Operations
  const addMenuItem = useCallback(
    async (itemData) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          const created = await menuService.createRemoteItem(activeRestaurantId, itemData);
          setMenuItems((prev) => [created, ...prev]);
          addNotification('Menu Item Added', `${created.name} saved to cloud menu.`, 'success');
        } catch (err) {
          addNotification('Failed Adding Dish', err.message, 'warning');
        }
        return;
      }

      setMenuItems((prev) => {
        const { newItem, items } = menuService.createItem(prev, itemData);
        addNotification('Menu Item Added', `${newItem.name} is now on the menu.`, 'success');
        return items;
      });
    },
    [activeRestaurantId, addNotification]
  );

  const updateMenuItem = useCallback(
    async (updatedItem) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          const saved = await menuService.updateRemoteItem(activeRestaurantId, updatedItem);
          setMenuItems((prev) => prev.map((m) => (m.id === saved.id ? saved : m)));
          addNotification('Menu Updated', `${saved.name} updated in database.`, 'info');
        } catch (err) {
          addNotification('Menu Update Failed', err.message, 'warning');
        }
        return;
      }

      setMenuItems((prev) => menuService.updateItem(prev, updatedItem));
      addNotification('Menu Updated', `${updatedItem.name} has been updated.`, 'info');
    },
    [activeRestaurantId, addNotification]
  );

  const toggleMenuItemAvailability = useCallback(
    async (itemId) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        const current = menuItems.find((m) => m.id === itemId);
        if (!current) return;
        try {
          const updated = await menuService.patchRemoteFlags(activeRestaurantId, itemId, {
            is_available: !current.isAvailable,
          });
          setMenuItems((prev) => prev.map((m) => (m.id === itemId ? updated : m)));
          addNotification(
            'Item Availability Changed',
            `${updated.name} is now ${updated.isAvailable ? 'Available' : 'Unavailable (86ed)'}`,
            'info'
          );
        } catch (err) {
          addNotification('Toggle Failed', err.message, 'warning');
        }
        return;
      }

      setMenuItems((prev) => {
        const { toggledItem, items } = menuService.toggleAvailability(prev, itemId);
        if (toggledItem) {
          addNotification(
            'Item Availability Changed',
            `${toggledItem.name} is now ${toggledItem.isAvailable ? 'Available' : 'Unavailable (86ed)'}`,
            'info'
          );
        }
        return items;
      });
    },
    [activeRestaurantId, menuItems, addNotification]
  );

  const toggleMenuItemFeatured = useCallback(
    async (itemId) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        const current = menuItems.find((m) => m.id === itemId);
        if (!current) return;
        try {
          const updated = await menuService.patchRemoteFlags(activeRestaurantId, itemId, {
            is_featured: !current.isFeatured,
          });
          setMenuItems((prev) => prev.map((m) => (m.id === itemId ? updated : m)));
          addNotification(
            updated.isFeatured ? 'Marked as Featured' : 'Removed from Featured',
            `${updated.name} updated.`,
            'info'
          );
        } catch (err) {
          addNotification('Feature Toggle Failed', err.message, 'warning');
        }
        return;
      }

      setMenuItems((prev) => {
        const { toggledItem, items } = menuService.toggleFeatured(prev, itemId);
        if (toggledItem) {
          addNotification(
            toggledItem.isFeatured ? 'Marked as Featured' : 'Removed from Featured',
            `${toggledItem.name} ${toggledItem.isFeatured ? 'highlighted on storefront' : 'unpinned'}.`,
            'info'
          );
        }
        return items;
      });
    },
    [activeRestaurantId, menuItems, addNotification]
  );

  const deleteMenuItem = useCallback(
    async (itemId) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          await menuService.deleteRemoteItem(activeRestaurantId, itemId);
          setMenuItems((prev) => prev.filter((m) => m.id !== itemId));
          addNotification('Menu Item Removed', 'Dish removed from database catalog.', 'info');
        } catch (err) {
          addNotification('Delete Failed', err.message, 'warning');
        }
        return;
      }

      setMenuItems((prev) => menuService.deleteItem(prev, itemId));
      addNotification('Menu Item Removed', 'The item was deleted from the menu catalog.', 'info');
    },
    [activeRestaurantId, addNotification]
  );

  // Customer CRM Operations
  const addCustomer = useCallback(
    async (custData) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          const created = await customerService.createRemoteCustomer(activeRestaurantId, custData);
          setCustomers((prev) => [created, ...prev]);
          addNotification('Customer Profile Created', `${created.name} added to CRM.`, 'success');
        } catch (err) {
          addNotification('CRM Create Failed', err.message, 'warning');
        }
        return;
      }

      setCustomers((prev) => {
        const { customer, customers: nextList } = customerService.createCustomer(prev, custData);
        addNotification('Customer Profile Created', `${customer.name} added to CRM.`, 'success');
        return nextList;
      });
    },
    [activeRestaurantId, addNotification]
  );

  const updateCustomer = useCallback(
    async (custData) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          const saved = await customerService.updateRemoteCustomer(activeRestaurantId, custData);
          setCustomers((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
          addNotification('Customer Updated', `${saved.name} profile saved.`, 'info');
        } catch (err) {
          addNotification('CRM Update Failed', err.message, 'warning');
        }
        return;
      }

      setCustomers((prev) => customerService.updateCustomer(prev, custData));
      addNotification('Customer Updated', `${custData.name} profile saved.`, 'info');
    },
    [activeRestaurantId, addNotification]
  );

  // Tables
  const updateTableStatus = useCallback(
    async (tableId, newStatus) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          await restaurantService.updateRemoteTableStatus(activeRestaurantId, tableId, newStatus);
        } catch (err) {
          addNotification('Table Update Failed', err.message, 'warning');
          return;
        }
      }
      setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, status: newStatus } : t)));
    },
    [activeRestaurantId, addNotification]
  );

  // Payments / Refunds
  const processRefund = useCallback(
    async (transactionId, reason) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        const targetTxn = transactionsRef.current.find((t) => t.id === transactionId);
        try {
          const updatedTxn = await paymentService.processRemoteRefund(
            activeRestaurantId,
            targetTxn,
            reason
          );
          if (updatedTxn) {
            setTransactions((prev) =>
              prev.map((t) => (t.id === transactionId ? updatedTxn : t))
            );
          }
          addNotification(
            'Refund Processed',
            `Transaction #${transactionId} marked as refunded.`,
            'warning'
          );
        } catch (err) {
          addNotification('Refund Failed', err.message, 'warning');
        }
        return;
      }

      setTransactions((prev) => paymentService.processRefund(prev, transactionId, reason));
      addNotification('Refund Processed', `Transaction #${transactionId} marked as refunded.`, 'warning');
    },
    [activeRestaurantId, addNotification]
  );

  // Staff Operations
  const addStaffMember = useCallback(
    async (newStaff) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          const created = await staffService.createRemoteMember(activeRestaurantId, newStaff);
          setStaff((prev) => [...prev, created]);
          addNotification('Staff Member Added', `${created.name} added as ${created.role}.`, 'success');
        } catch (err) {
          addNotification('Add Staff Failed', err.message, 'warning');
        }
        return;
      }

      setStaff((prev) => {
        const { member, staff: nextList } = staffService.createMember(prev, newStaff);
        addNotification('Staff Member Added', `${member.name} added as ${member.role}.`, 'success');
        return nextList;
      });
    },
    [activeRestaurantId, addNotification]
  );

  const updateStaffMember = useCallback(
    async (updatedMember) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          const saved = await staffService.updateRemoteMember(activeRestaurantId, updatedMember);
          setStaff((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
          addNotification('Staff Profile Updated', `${saved.name} role & details updated.`, 'info');
        } catch (err) {
          addNotification('Staff Update Failed', err.message, 'warning');
        }
        return;
      }

      setStaff((prev) => staffService.updateMember(prev, updatedMember));
      addNotification('Staff Profile Updated', `${updatedMember.name} role & details updated.`, 'info');
    },
    [activeRestaurantId, addNotification]
  );

  const updateStaffStatus = useCallback(
    async (staffId, status) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        const target = staff.find((s) => s.id === staffId);
        if (target) {
          await updateStaffMember({ ...target, status });
          return;
        }
      }
      setStaff((prev) => staffService.updateStatus(prev, staffId, status));
      addNotification('Shift Status Updated', `Staff status changed to ${status}.`, 'info');
    },
    [activeRestaurantId, staff, updateStaffMember, addNotification]
  );

  const deleteStaffMember = useCallback(
    async (staffId) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          await staffService.deleteRemoteMember(activeRestaurantId, staffId);
          setStaff((prev) => prev.filter((s) => s.id !== staffId));
          addNotification('Staff Member Removed', 'Staff profile removed from roster.', 'info');
        } catch (err) {
          addNotification('Remove Staff Failed', err.message, 'warning');
        }
        return;
      }

      setStaff((prev) => staffService.deleteMember(prev, staffId));
      addNotification('Staff Member Removed', 'Staff profile removed from roster.', 'info');
    },
    [activeRestaurantId, addNotification]
  );

  // Inventory Operations
  const upsertInventoryItem = useCallback(
    async (item) => {
      if (isSupabaseConfigured && activeRestaurantId) {
        try {
          const saved = await inventoryService.upsertRemoteItem(activeRestaurantId, item);
          setInventory((prev) => {
            const exists = prev.some((i) => i.id === saved.id);
            return exists ? prev.map((i) => (i.id === saved.id ? saved : i)) : [saved, ...prev];
          });
          addNotification('Inventory Saved', `${saved.ingredientName} stock updated.`, 'success');
        } catch (err) {
          addNotification('Inventory Error', err.message, 'warning');
        }
        return;
      }
      setInventory((prev) => inventoryService.restockLocal(prev, item.id, item.delta || 0));
    },
    [activeRestaurantId, addNotification]
  );

  // Factory reset (Demo mode only)
  const resetDemoData = useCallback(() => {
    if (isSupabaseConfigured) {
      addNotification(
        'Cloud Mode Active',
        'Factory reset applies only to local browser demo mode.',
        'info'
      );
      return;
    }
    setOrders(orderService.reset());
    setMenuItems(menuService.reset());
    setTables(INITIAL_TABLES);
    setCustomers(customerService.reset());
    setStaff(staffService.reset());
    setTransactions(paymentService.reset());
    setInventory(inventoryService.reset());
    setAiInsights(INITIAL_AI_INSIGHTS);
    setCart([]);
    setAppliedPromo(null);
    addNotification('Demo Reset Complete', 'All demo data has been restored to factory defaults.', 'info');
  }, [addNotification]);

  const activeOrders = orders.filter(
    (o) => o.orderStatus !== 'completed' && o.orderStatus !== 'cancelled'
  );
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((acc, o) => acc + o.total, 0);
  const averageOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;
  const revenueGrowth = INITIAL_ANALYTICS.summary.revenueGrowth;

  return (
    <RestaurantContext.Provider
      value={{
        activeRestaurantId,
        storefrontRestaurant,
        storefrontLoading,
        storefrontError,
        loadStorefrontBySlug,
        isHydratingData,
        dataError,
        retryCloudSync,
        orders,
        activeOrders,
        menuItems,
        categories,
        tables,
        customers,
        staff,
        transactions,
        inventory,
        upsertInventoryItem,
        aiInsights,
        settings,
        setSettings,
        cart,
        cartSubtotal,
        appliedPromo,
        activeDiscount,
        applyPromoCode,
        removePromoCode,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        activeTableNumber,
        setActiveTableNumber,
        diningMode,
        setDiningMode,
        activeCustomerOrderId,
        setActiveCustomerOrderId,
        placeOrder,
        createDemoKitchenOrder,
        updateOrderStatus,
        updateOrderPriority,
        updateOrderNotes,
        updateOrderPaymentStatus,
        orderSyncInfo: orderSubscriptionService.getSyncInfo(),
        addMenuItem,
        updateMenuItem,
        toggleMenuItemAvailability,
        toggleMenuItemFeatured,
        deleteMenuItem,
        addCustomer,
        updateCustomer,
        updateTableStatus,
        processRefund,
        addStaffMember,
        updateStaffMember,
        updateStaffStatus,
        deleteStaffMember,
        resetDemoData,
        notifications,
        addNotification,
        dismissNotification,
        totalRevenue,
        averageOrderValue,
        revenueGrowth,
        analyticsData: INITIAL_ANALYTICS,
        socialCampaigns: INITIAL_SOCIAL_CAMPAIGNS,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export const useRestaurant = () => {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return context;
};
