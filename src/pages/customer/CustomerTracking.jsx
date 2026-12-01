import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  CheckCircle2,
  ChefHat,
  Bell,
  ArrowLeft,
  Flame,
  CreditCard,
  History,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency, formatTime } from '../../lib/utils';
import { isSupabaseConfigured } from '../../lib/supabase';
import { orderService, normalizeOrder, saveOrderTrackingToken } from '../../services/orderService';
import { orderSubscriptionService } from '../../services/orderSubscriptionService';

const PAYMENT_STATUS_STYLES = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  refunded: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const CustomerTracking = ({ orderId, trackingToken, onBackToMenu }) => {
  const { orders, activeCustomerOrderId, addNotification } = useRestaurant();
  const [waiterRequested, setWaiterRequested] = useState(false);
  const [remoteOrder, setRemoteOrder] = useState(null);
  const [loadingRemote, setLoadingRemote] = useState(false);

  const explicitId = orderId || '';
  const targetOrderId = explicitId || activeCustomerOrderId;
  const matchedLocalOrder = targetOrderId ? orders.find((o) => o.id === targetOrderId) : orders[0];
  const matchedOrder = matchedLocalOrder || remoteOrder;

  useEffect(() => {
    document.title = targetOrderId
      ? `Track Order #${targetOrderId} — RestaurantOS`
      : 'Order Tracking — RestaurantOS';
  }, [targetOrderId]);

  useEffect(() => {
    if (trackingToken && explicitId) {
      saveOrderTrackingToken(explicitId, trackingToken);
    }
  }, [explicitId, trackingToken]);

  useEffect(() => {
    if (!isSupabaseConfigured || !targetOrderId) return;
    let active = true;
    setLoadingRemote(true);
    orderService
      .fetchPublicTracking(targetOrderId, trackingToken)
      .then((res) => {
        if (active && res) setRemoteOrder(res);
      })
      .finally(() => {
        if (active) setLoadingRemote(false);
      });
    return () => {
      active = false;
    };
  }, [targetOrderId, trackingToken]);

  // Subscribe to Realtime updates for this specific order when running against Supabase
  const trackedDbId = matchedOrder?.dbId;
  useEffect(() => {
    if (!isSupabaseConfigured || !trackedDbId) return;
    return orderSubscriptionService.subscribeSingleOrderRealtime({
      orderDbId: trackedDbId,
      onOrderUpdated: (updatedRow) => {
        setRemoteOrder((prev) =>
          normalizeOrder({
            ...(prev || {}),
            orderStatus: updatedRow.order_status,
            paymentStatus: updatedRow.payment_status,
            timeline: Array.isArray(updatedRow.timeline) ? updatedRow.timeline : prev?.timeline,
            estimatedPrepMinutes: updatedRow.estimated_prep_minutes || prev?.estimatedPrepMinutes,
          })
        );
      },
    });
  }, [trackedDbId]);

  if (loadingRemote && !matchedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-magenta-600 mx-auto" />
        <p className="text-xs font-bold text-burgundy-900 uppercase tracking-wider">
          Fetching Live Order Status...
        </p>
      </div>
    );
  }

  // Graceful fallback when an invalid orderId is visited directly
  if (explicitId && !matchedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl p-8 border border-lavender-200 shadow-elevated text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-burgundy-950">
            Order #{explicitId} Not Found
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary leading-relaxed">
            This demo session only stores orders created locally in your browser or seeded in demo state. Place a new order from the menu to track it live.
          </p>
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-2xl bg-burgundy-800 hover:bg-burgundy-900 text-white text-xs font-bold shadow-sm transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Restaurant Menu</span>
          </button>
        </div>
      </div>
    );
  }

  const currentOrder = matchedOrder || orders[0];

  // 5-stage visual progress matching Phase 3 specification
  const steps = [
    { key: 'pending', label: 'Pending', desc: 'Sent to host terminal' },
    { key: 'accepted', label: 'Accepted', desc: 'Confirmed & queued for prep' },
    { key: 'preparing', label: 'Preparing', desc: 'Chefs cooking your dishes' },
    { key: 'ready', label: 'Ready', desc: 'Plated & ready for handoff' },
    { key: 'completed', label: 'Completed', desc: 'Served / Picked up' },
  ];

  const getStepIndex = (status) => {
    switch (status) {
      case 'pending':
        return 0;
      case 'accepted':
        return 1;
      case 'preparing':
        return 2;
      case 'ready':
        return 3;
      case 'completed':
        return 4;
      default:
        return 0;
    }
  };

  const currentStepIdx = getStepIndex(currentOrder?.orderStatus || 'pending');
  const progressPercent = (currentStepIdx / (steps.length - 1)) * 100;
  const paymentStatus = currentOrder?.paymentStatus || 'pending';

  const handleCallWaiter = () => {
    setWaiterRequested(true);
    addNotification(
      'Table Assistance Requested',
      currentOrder?.type === 'dine-in'
        ? `Server notified for Table #${currentOrder?.tableNumber || '03'} (Order #${currentOrder?.id}).`
        : `Front counter notified for Order #${currentOrder?.id}.`,
      'info'
    );
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToMenu}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-lavender-200 text-burgundy-900 text-xs font-bold hover:bg-lavender-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Menu</span>
        </button>

        <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          <span>Demo Order Tracker</span>
        </span>
      </div>

      {/* Main Status Hero Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-elevated text-center space-y-4 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-magenta-500/5 rounded-full blur-2xl pointer-events-none" />

        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white flex items-center justify-center mx-auto shadow-soft">
          {currentStepIdx === 2 ? (
            <Flame className="w-8 h-8 text-magenta-200 animate-bounce" />
          ) : currentStepIdx === 3 ? (
            <Bell className="w-8 h-8 text-amber-200 animate-pulse" />
          ) : currentStepIdx === 4 ? (
            <CheckCircle2 className="w-8 h-8 text-emerald-200" />
          ) : (
            <ChefHat className="w-8 h-8 text-white" />
          )}
        </div>

        <div>
          <span className="text-xs uppercase font-extrabold tracking-wider text-magenta-700">
            Order #{currentOrder?.id} · {currentOrder?.orderStatus?.toUpperCase()}
          </span>
          <h2 className="text-2xl font-black text-burgundy-950 mt-1">
            {currentStepIdx === 0 && 'Order Pending Verification'}
            {currentStepIdx === 1 && 'Order Accepted by Kitchen'}
            {currentStepIdx === 2 && 'Chefs are Preparing Your Meal'}
            {currentStepIdx === 3 && 'Plated & Ready!'}
            {currentStepIdx === 4 && 'Order Completed'}
          </h2>
          <p className="text-xs text-brand-textSecondary mt-1">
            {currentOrder?.type === 'dine-in'
              ? `Dine-In Service · Table #${currentOrder?.tableNumber || '03'}`
              : 'Takeaway Order · Front Pickup Counter'}
          </p>
        </div>

        {/* Estimated Preparation Timer */}
        <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-2xl bg-lavender-50 border border-lavender-200 text-xs">
          <Clock className="w-4 h-4 text-burgundy-800" />
          <span className="text-brand-textSecondary">Estimated Prep Time:</span>
          <strong className="text-burgundy-950 font-bold">
            ~{currentOrder?.estimatedPrepMinutes || 15} mins
          </strong>
        </div>

        {/* Animated Linear Progress Bar */}
        <div className="pt-2 space-y-1.5">
          <div className="h-2 w-full rounded-full bg-lavender-100 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(8, progressPercent)}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-burgundy-800 to-magenta-600"
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold text-brand-textSecondary">
            {steps.map((s, idx) => (
              <span
                key={s.key}
                className={idx <= currentStepIdx ? 'text-burgundy-900' : ''}
              >
                {s.label}
              </span>
            ))}
          </div>
        </div>
      </motion.div>

      {/* 5-Stage Visual Stepper */}
      <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm space-y-4">
        <h3 className="font-extrabold text-sm text-brand-textPrimary">Live Preparation Stages</h3>

        <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-lavender-200">
          {steps.map((st, idx) => {
            const isFinished = idx < currentStepIdx;
            const isCurrent = idx === currentStepIdx;

            return (
              <div key={st.key} className="relative flex items-start space-x-3">
                <div
                  className={`absolute -left-6 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    isFinished
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                      ? 'bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white ring-4 ring-magenta-100'
                      : 'bg-white border-2 border-lavender-300 text-brand-textSecondary'
                  }`}
                >
                  {isFinished ? '✓' : idx + 1}
                </div>

                <div className="flex-1">
                  <p
                    className={`font-bold text-xs sm:text-sm ${
                      isCurrent
                        ? 'text-burgundy-950 font-extrabold'
                        : isFinished
                        ? 'text-brand-textPrimary'
                        : 'text-brand-textSecondary'
                    }`}
                  >
                    {st.label}
                  </p>
                  <p className="text-[11px] text-brand-textSecondary">{st.desc}</p>
                </div>

                {isCurrent && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-magenta-50 text-magenta-700 border border-magenta-200">
                    Current
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Order Timeline Events */}
      {Array.isArray(currentOrder?.timeline) && currentOrder.timeline.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm space-y-3">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-magenta-600" />
            <h3 className="font-extrabold text-sm text-brand-textPrimary">Order Timeline</h3>
          </div>

          <div className="space-y-3">
            {currentOrder.timeline.map((event, idx) => (
              <div
                key={`${event.status}-${idx}`}
                className="flex items-start justify-between gap-3 text-xs p-3 rounded-2xl bg-lavender-50/70 border border-lavender-100"
              >
                <div>
                  <p className="font-bold text-brand-textPrimary">{event.label}</p>
                  <p className="text-[11px] text-brand-textSecondary mt-0.5">
                    {event.actor || 'RestaurantOS'}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-burgundy-900 shrink-0">
                  {formatTime(event.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Order Itemized Summary & Payment Status Card */}
      <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-lavender-100">
          <div>
            <h4 className="font-bold text-sm text-brand-textPrimary">Order Items & Payment</h4>
            <p className="text-[11px] text-brand-textSecondary">
              Order #{currentOrder?.id} · {currentOrder?.customerName}
            </p>
          </div>
          <span className="font-extrabold text-base text-burgundy-950">
            {formatCurrency(currentOrder?.total)}
          </span>
        </div>

        <div className="space-y-2.5 text-xs">
          {currentOrder?.items?.map((item, i) => (
            <div key={i} className="flex justify-between items-start gap-2">
              <div>
                <p className="font-semibold text-brand-textPrimary">
                  <span className="text-burgundy-800 mr-1.5">{item.quantity}x</span>
                  {item.name}
                </p>
                {Array.isArray(item.addons) && item.addons.length > 0 && (
                  <p className="text-[10px] text-magenta-700 font-medium">
                    + {item.addons.map((a) => a.name).join(', ')}
                  </p>
                )}
                {item.specialInstructions && (
                  <p className="text-[10px] text-brand-textSecondary italic">
                    Note: {item.specialInstructions}
                  </p>
                )}
              </div>
              <span className="font-semibold text-brand-textSecondary shrink-0">
                {formatCurrency(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-lavender-100 space-y-1 text-xs text-brand-textSecondary">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(currentOrder?.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax</span>
            <span>{formatCurrency(currentOrder?.tax)}</span>
          </div>
          {Number(currentOrder?.serviceFee || 0) > 0 && (
            <div className="flex justify-between">
              <span>Service Charge</span>
              <span>{formatCurrency(currentOrder?.serviceFee)}</span>
            </div>
          )}
          {Number(currentOrder?.discount || 0) > 0 && (
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Discount {currentOrder?.promoCode ? `(${currentOrder.promoCode})` : ''}</span>
              <span>-{formatCurrency(currentOrder.discount)}</span>
            </div>
          )}
          <div className="flex justify-between font-black text-burgundy-950 pt-1">
            <span>Total</span>
            <span>{formatCurrency(currentOrder?.total)}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-lavender-100 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-1.5 text-brand-textSecondary">
            <CreditCard className="w-3.5 h-3.5 text-magenta-600" />
            <span>Payment Status ({currentOrder?.paymentMethod?.toUpperCase()} Demo):</span>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
              PAYMENT_STATUS_STYLES[paymentStatus] || PAYMENT_STATUS_STYLES.pending
            }`}
          >
            {paymentStatus === 'paid'
              ? 'Paid (Demo)'
              : paymentStatus === 'pending'
              ? 'Pending at Counter'
              : paymentStatus}
          </span>
        </div>
      </div>

      {/* Non-blocking Assistance Action */}
      <div className="text-center pt-1">
        <button
          type="button"
          onClick={handleCallWaiter}
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-2xl bg-white border border-lavender-200 text-xs font-bold text-burgundy-900 hover:bg-lavender-100 transition-colors shadow-sm"
        >
          <Bell className="w-3.5 h-3.5 text-magenta-600" />
          <span>
            {waiterRequested
              ? 'Waiter Notified ✓ (Click to Ping Again)'
              : 'Call Waiter / Request Table Assistance'}
          </span>
        </button>
      </div>
    </div>
  );
};
