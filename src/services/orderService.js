import { INITIAL_ORDERS } from '../data/mockData';
import { storageClient, STORAGE_KEYS } from './storageClient';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const ORDER_ALLOWED_TRANSITIONS = {
  pending: ['accepted', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
};

const VALID_STATUSES = Object.keys(ORDER_ALLOWED_TRANSITIONS);
const TRACKING_TOKENS_KEY = 'aura_order_tracking_tokens';

const STATUS_LABELS = {
  pending: 'Order Received on Terminal',
  accepted: 'Accepted by Kitchen & Host',
  preparing: 'Cooking Started on Station',
  ready: 'Plated & Ready at Pass',
  completed: 'Order Completed & Served',
  cancelled: 'Order Rejected / Cancelled',
};

const DEFAULT_ORDER_BY_ID = Object.fromEntries(INITIAL_ORDERS.map((o) => [o.id, o]));

const getStageTimestampFromTimeline = (timeline, stage) => {
  if (!Array.isArray(timeline)) return null;
  const match = timeline.find((entry) => entry.status === stage);
  return match?.timestamp || null;
};

const deriveInitialPriority = (order) => {
  if (order.priority === 'vip' || order.priority === 'rush' || order.priority === 'normal') {
    return order.priority;
  }
  const notes = (order.kitchenNotes || '').toLowerCase();
  if (notes.includes('vip') || notes.includes('priority') || notes.includes('anniversary')) {
    return 'vip';
  }
  const itemCount = (order.items || []).reduce((acc, item) => acc + (item.quantity || 1), 0);
  if (itemCount >= 5) return 'rush';
  return 'normal';
};

export const normalizeOrder = (order) => {
  const seed = DEFAULT_ORDER_BY_ID[order.id];
  const timeline =
    Array.isArray(order.timeline) && order.timeline.length > 0
      ? order.timeline
      : seed?.timeline || [
          {
            status: order.orderStatus || 'pending',
            label: STATUS_LABELS[order.orderStatus] || 'Order Logged on Terminal',
            timestamp: order.createdAt,
            actor: 'RestaurantOS',
          },
        ];

  return {
    ...order,
    priority: deriveInitialPriority(order),
    acceptedAt: order.acceptedAt || getStageTimestampFromTimeline(timeline, 'accepted'),
    preparingStartedAt:
      order.preparingStartedAt || getStageTimestampFromTimeline(timeline, 'preparing'),
    readyAt: order.readyAt || getStageTimestampFromTimeline(timeline, 'ready'),
    completedAt: order.completedAt || getStageTimestampFromTimeline(timeline, 'completed'),
    cancelledAt: order.cancelledAt || getStageTimestampFromTimeline(timeline, 'cancelled'),
    timeline,
  };
};

export const mapDbOrderRow = (row) =>
  normalizeOrder({
    id: row.order_code,
    dbId: row.id,
    trackingToken: row.tracking_token,
    restaurantId: row.restaurant_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email || '',
    type: row.type === 'dine_in' ? 'dine-in' : row.type || 'dine-in',
    tableNumber: row.table_number,
    pickupInstructions: row.pickup_instructions || '',
    items: (row.order_items || []).map((i) => ({
      id: i.menu_item_id || i.id,
      name: i.item_name,
      price: Number(i.item_price),
      quantity: i.quantity,
      specialInstructions: i.special_instructions || '',
      addons: Array.isArray(i.addons) ? i.addons : [],
    })),
    subtotal: Number(row.subtotal),
    tax: Number(row.tax),
    serviceFee: Number(row.service_fee),
    discount: Number(row.discount),
    promoCode: row.promo_code || '',
    total: Number(row.total),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    priority: row.priority,
    createdAt: row.created_at,
    estimatedPrepMinutes: row.estimated_prep_minutes || 15,
    kitchenNotes: row.kitchen_notes || '',
    rejectionReason: row.rejection_reason || null,
    acceptedAt: row.accepted_at,
    preparingStartedAt: row.preparing_started_at,
    readyAt: row.ready_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    timeline: Array.isArray(row.timeline) ? row.timeline : [],
  });

export const saveOrderTrackingToken = (orderCode, trackingToken) => {
  if (!orderCode || !trackingToken) return;
  const map = storageClient.read(TRACKING_TOKENS_KEY, {});
  storageClient.write(TRACKING_TOKENS_KEY, { ...map, [orderCode]: trackingToken });
};

export const getOrderTrackingToken = (orderCode) => {
  const map = storageClient.read(TRACKING_TOKENS_KEY, {});
  return map[orderCode] || null;
};

export const validateOrderTransition = (currentStatus, nextStatus, { allowOverride = false } = {}) => {
  if (!VALID_STATUSES.includes(nextStatus)) {
    return { valid: false, reason: `Unknown target status "${nextStatus}".` };
  }
  if (!nextStatus || currentStatus === nextStatus) {
    return { valid: false, reason: `Order is already "${currentStatus}".` };
  }
  const allowedTargets = ORDER_ALLOWED_TRANSITIONS[currentStatus] || [];
  if (allowedTargets.includes(nextStatus)) {
    return { valid: true, override: false };
  }
  if (allowOverride) {
    return { valid: true, override: true };
  }
  return {
    valid: false,
    reason: `Cannot move order from "${currentStatus}" directly to "${nextStatus}". Allowed next: ${
      allowedTargets.length ? allowedTargets.join(', ') : 'none (terminal status)'
    }.`,
  };
};

export const orderService = {
  getAll: () => {
    const list = storageClient.read(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
    return Array.isArray(list) ? list.map(normalizeOrder) : INITIAL_ORDERS.map(normalizeOrder);
  },

  saveAll: (orders) => {
    storageClient.write(STORAGE_KEYS.ORDERS, orders);
    return orders;
  },

  validateTransition: validateOrderTransition,

  fetchRemoteOrders: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message || 'Failed loading orders from Supabase.');
    return (data || []).map(mapDbOrderRow);
  },

  createRemoteOrder: async (restaurantId, orderInput) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const {
      customerName,
      customerPhone,
      customerEmail = '',
      type = 'dine-in',
      tableNumber = '03',
      paymentMethod = 'upi',
      kitchenNotes = '',
      pickupInstructions = '',
      promoCode = '',
      cart = [],
    } = orderInput;

    const { data, error } = await supabase.rpc('place_customer_order', {
      p_restaurant_id: restaurantId,
      p_customer_name: customerName || 'Guest Patron',
      p_customer_phone: customerPhone || '+1 (555) 000-0000',
      p_customer_email: customerEmail || '',
      p_type: type === 'dine-in' ? 'dine_in' : 'takeaway',
      p_table_number: type === 'dine-in' ? tableNumber : null,
      p_pickup_instructions: type === 'takeaway' ? pickupInstructions : '',
      p_payment_method: paymentMethod === 'cash' ? 'cash' : paymentMethod === 'card' ? 'card' : 'upi',
      p_kitchen_notes: kitchenNotes || '',
      p_promo_code: promoCode || '',
      p_items: cart.map((item) => ({
        menu_item_id: item.id,
        quantity: item.quantity,
        special_instructions: item.specialInstructions || '',
        addons: item.addons || [],
      })),
    });

    if (error) throw new Error(error.message || 'Could not place order in database.');

    saveOrderTrackingToken(data.order_code, data.tracking_token);

    // Fetch clean mapped view using tracking token (works for both guests and authenticated users)
    const tracked = await orderService.fetchPublicTracking(data.order_code, data.tracking_token);
    if (tracked) return tracked;

    return normalizeOrder({
      id: data.order_code,
      dbId: data.order_id,
      trackingToken: data.tracking_token,
      restaurantId,
      customerName,
      customerPhone,
      customerEmail,
      type,
      tableNumber: type === 'dine-in' ? tableNumber : null,
      pickupInstructions,
      items: cart,
      subtotal: Number(data.subtotal),
      tax: Number(data.tax),
      serviceFee: Number(data.service_fee),
      discount: Number(data.discount),
      promoCode,
      total: Number(data.total),
      paymentMethod,
      paymentStatus: data.payment_status,
      orderStatus: data.order_status,
      createdAt: data.created_at,
      estimatedPrepMinutes: 15,
      kitchenNotes,
    });
  },

  fetchPublicTracking: async (orderCode, tokenOverride = null) => {
    if (!isSupabaseConfigured || !supabase || !orderCode) return null;
    const token = tokenOverride || getOrderTrackingToken(orderCode);
    if (!token) return null;

    const { data, error } = await supabase.rpc('get_public_order_tracking', {
      p_order_code: orderCode,
      p_tracking_token: token,
    });

    if (error || !data) return null;
    return normalizeOrder(data);
  },

  updateRemoteStatus: async (order, newStatus, kitchenNotes = null, actor = 'Kitchen KDS', options = {}) => {
    if (!isSupabaseConfigured || !supabase || !order?.dbId || !order?.restaurantId) return null;

    const validation = validateOrderTransition(order.orderStatus, newStatus, {
      allowOverride: Boolean(options.allowOverride),
    });
    if (!validation.valid) {
      return { ok: false, error: validation.reason };
    }

    const nowIso = new Date().toISOString();
    const labelSuffix =
      newStatus === 'cancelled' && options.rejectionReason ? ` (${options.rejectionReason})` : '';
    const nextTimeline = [
      ...(Array.isArray(order.timeline) ? order.timeline : []),
      {
        status: newStatus,
        label: `${STATUS_LABELS[newStatus] || `Moved to ${newStatus}`}${labelSuffix}`,
        timestamp: nowIso,
        actor,
      },
    ];

    const patch = {
      order_status: newStatus,
      timeline: nextTimeline,
      ...(kitchenNotes !== null ? { kitchen_notes: kitchenNotes } : {}),
    };
    if (newStatus === 'accepted') patch.accepted_at = order.acceptedAt || nowIso;
    if (newStatus === 'preparing') patch.preparing_started_at = order.preparingStartedAt || nowIso;
    if (newStatus === 'ready') patch.ready_at = nowIso;
    if (newStatus === 'completed') patch.completed_at = nowIso;
    if (newStatus === 'cancelled') {
      patch.cancelled_at = nowIso;
      if (options.rejectionReason) patch.rejection_reason = options.rejectionReason;
    }

    const { data, error } = await supabase
      .from('orders')
      .update(patch)
      .eq('id', order.dbId)
      .eq('restaurant_id', order.restaurantId)
      .select('*, order_items(*)')
      .single();

    if (error) {
      return { ok: false, error: error.message || 'Database rejected order status update.' };
    }
    return { ok: true, updatedOrder: mapDbOrderRow(data) };
  },

  updateRemoteFields: async (order, dbPatch) => {
    if (!isSupabaseConfigured || !supabase || !order?.dbId || !order?.restaurantId) return null;
    const { data, error } = await supabase
      .from('orders')
      .update(dbPatch)
      .eq('id', order.dbId)
      .eq('restaurant_id', order.restaurantId)
      .select('*, order_items(*)')
      .single();

    if (error) throw new Error(error.message || 'Failed updating order record.');
    return mapDbOrderRow(data);
  },

  createOrder: (currentOrders, orderInput, settings) => {
    const {
      customerName,
      customerPhone,
      customerEmail = '',
      type = 'dine-in',
      tableNumber = '03',
      paymentMethod = 'upi',
      kitchenNotes = '',
      pickupInstructions = '',
      discount = 0,
      promoCode = '',
      priority = null,
      cart = [],
    } = orderInput;

    const subtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
    const tax = (subtotal * settings.taxRate) / 100;
    const serviceFee = type === 'dine-in' ? (subtotal * settings.serviceChargeRate) / 100 : 0;
    const appliedDiscount = Math.min(subtotal, Number(discount || 0));
    const total = Math.max(0, subtotal + tax + serviceFee - appliedDiscount);

    const orderNumber = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = new Date().toISOString();
    const initialStatus = settings.autoAcceptOrders ? 'accepted' : 'pending';
    const paymentStatus = paymentMethod === 'cash' ? 'pending' : 'paid';

    const timeline = [
      {
        status: 'pending',
        label:
          type === 'dine-in'
            ? `Demo Order Placed via Table #${tableNumber} QR`
            : 'Demo Takeaway Order Placed',
        timestamp: nowIso,
        actor: 'Customer Ordering App',
      },
    ];

    if (initialStatus === 'accepted') {
      timeline.push({
        status: 'accepted',
        label: 'Auto-Accepted & Ticketed to Kitchen',
        timestamp: nowIso,
        actor: 'RestaurantOS Automation',
      });
    }

    const combinedNotes = [
      type === 'takeaway' && pickupInstructions ? `Pickup: ${pickupInstructions}` : '',
      kitchenNotes,
    ]
      .filter(Boolean)
      .join(' | ');

    const newOrder = normalizeOrder({
      id: orderNumber,
      customerName: customerName || 'Guest Patron',
      customerPhone: customerPhone || '+1 (555) 000-0000',
      customerEmail: customerEmail || 'guest@auradining.com',
      type,
      tableNumber: type === 'dine-in' ? tableNumber : null,
      pickupInstructions: type === 'takeaway' ? pickupInstructions : '',
      items: cart.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        specialInstructions: i.specialInstructions || '',
        addons: i.addons || [],
      })),
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      serviceFee: parseFloat(serviceFee.toFixed(2)),
      discount: parseFloat(appliedDiscount.toFixed(2)),
      promoCode: promoCode || '',
      total: parseFloat(total.toFixed(2)),
      paymentMethod,
      paymentStatus,
      isDemoOrder: true,
      orderStatus: initialStatus,
      priority: priority || undefined,
      createdAt: nowIso,
      estimatedPrepMinutes: Math.max(12, Math.min(28, 10 + cart.length * 3)),
      kitchenNotes: combinedNotes,
      timeline,
    });

    const updated = [newOrder, ...currentOrders];
    storageClient.write(STORAGE_KEYS.ORDERS, updated);
    return { newOrder, orders: updated };
  },

  transitionStatus: (
    currentOrders,
    orderId,
    newStatus,
    kitchenNotes = null,
    actor = 'Admin Console',
    options = {}
  ) => {
    const targetOrder = currentOrders.find((o) => o.id === orderId);
    if (!targetOrder) {
      return { ok: false, error: `Order #${orderId} not found.`, orders: currentOrders };
    }

    const validation = validateOrderTransition(targetOrder.orderStatus, newStatus, {
      allowOverride: Boolean(options.allowOverride),
    });
    if (!validation.valid) {
      return { ok: false, error: validation.reason, orders: currentOrders };
    }

    const nowIso = new Date().toISOString();
    let updatedOrderRef = null;

    const updated = currentOrders.map((order) => {
      if (order.id !== orderId) return order;
      const prevTimeline = Array.isArray(order.timeline)
        ? order.timeline
        : [{ status: 'pending', label: 'Order Received', timestamp: order.createdAt, actor: 'System' }];

      const labelSuffix =
        newStatus === 'cancelled' && options.rejectionReason
          ? ` (${options.rejectionReason})`
          : '';

      const nextEntry = {
        status: newStatus,
        label: `${STATUS_LABELS[newStatus] || `Moved to ${newStatus}`}${labelSuffix}`,
        timestamp: nowIso,
        actor,
      };

      const timestampPatches = {};
      if (newStatus === 'accepted') timestampPatches.acceptedAt = order.acceptedAt || nowIso;
      if (newStatus === 'preparing') timestampPatches.preparingStartedAt = order.preparingStartedAt || nowIso;
      if (newStatus === 'ready') timestampPatches.readyAt = nowIso;
      if (newStatus === 'completed') timestampPatches.completedAt = nowIso;
      if (newStatus === 'cancelled') {
        timestampPatches.cancelledAt = nowIso;
        if (options.rejectionReason) {
          timestampPatches.rejectionReason = options.rejectionReason;
        }
      }

      updatedOrderRef = normalizeOrder({
        ...order,
        orderStatus: newStatus,
        ...timestampPatches,
        ...(kitchenNotes !== null ? { kitchenNotes } : {}),
        timeline: [...prevTimeline, nextEntry],
      });
      return updatedOrderRef;
    });

    storageClient.write(STORAGE_KEYS.ORDERS, updated);
    return { ok: true, orders: updated, updatedOrder: updatedOrderRef };
  },

  updateStatus: (currentOrders, orderId, newStatus, kitchenNotes = null, actor = 'Admin Console', options = {}) =>
    orderService.transitionStatus(currentOrders, orderId, newStatus, kitchenNotes, actor, options).orders,

  updatePriority: (currentOrders, orderId, priority) => {
    const validPriorities = ['normal', 'rush', 'vip'];
    const targetPriority = validPriorities.includes(priority) ? priority : 'normal';
    const updated = currentOrders.map((order) =>
      order.id === orderId ? { ...order, priority: targetPriority } : order
    );
    storageClient.write(STORAGE_KEYS.ORDERS, updated);
    return updated;
  },

  updateNotes: (currentOrders, orderId, kitchenNotes) => {
    const updated = currentOrders.map((order) =>
      order.id === orderId ? { ...order, kitchenNotes } : order
    );
    storageClient.write(STORAGE_KEYS.ORDERS, updated);
    return updated;
  },

  updatePaymentStatus: (currentOrders, orderId, newPaymentStatus) => {
    const updated = currentOrders.map((order) =>
      order.id === orderId ? { ...order, paymentStatus: newPaymentStatus } : order
    );
    storageClient.write(STORAGE_KEYS.ORDERS, updated);
    return updated;
  },

  reset: () => {
    const normalized = INITIAL_ORDERS.map(normalizeOrder);
    storageClient.write(STORAGE_KEYS.ORDERS, normalized);
    return normalized;
  },
};
