import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  Flame,
  Bell,
  CheckCircle2,
  AlertTriangle,
  CheckSquare,
  Square,
  XCircle,
  Sparkles,
  Zap,
  ChefHat,
  Check,
} from 'lucide-react';
import { formatTime } from '../../lib/utils';

const REJECT_REASONS = [
  'Ingredient out of stock',
  'Kitchen capacity / closing soon',
  'Duplicate ticket',
  'Customer requested cancel',
];

const formatDurationClock = (ms) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const getPriorityMeta = (priority) => {
  switch (priority) {
    case 'vip':
      return {
        label: 'VIP PRIORITY',
        next: 'normal',
        badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50',
        Icon: Sparkles,
      };
    case 'rush':
      return {
        label: 'RUSH',
        next: 'vip',
        badgeClass: 'bg-orange-500/25 text-orange-200 border-orange-400/50',
        Icon: Zap,
      };
    default:
      return {
        label: 'Normal',
        next: 'rush',
        badgeClass: 'bg-slate-700/70 text-slate-300 border-slate-600 hover:bg-slate-700',
        Icon: Clock,
      };
  }
};

export const computeTicketTimers = (order, nowMs) => {
  const createdMs = new Date(order.createdAt).getTime();
  const estPrepMins = order.estimatedPrepMinutes || 15;
  const prepStartMs = order.preparingStartedAt ? new Date(order.preparingStartedAt).getTime() : null;
  const readyMs = order.readyAt ? new Date(order.readyAt).getTime() : null;
  const completedMs = order.completedAt ? new Date(order.completedAt).getTime() : null;
  const cancelledMs = order.cancelledAt ? new Date(order.cancelledAt).getTime() : null;

  const endBoundaryMs = completedMs || cancelledMs || nowMs;
  const totalElapsedMs = Math.max(0, endBoundaryMs - createdMs);

  // Order waiting timer: counts wait time prior to kitchen firing, or total active wait for pending/accepted
  const waitStopMs = prepStartMs || readyMs || completedMs || cancelledMs || nowMs;
  const waitElapsedMs = Math.max(0, waitStopMs - createdMs);

  // Preparation timer: counts active cooking duration from preparingStartedAt until ready/completed
  const prepStopMs = readyMs || completedMs || cancelledMs || nowMs;
  const prepElapsedMs = prepStartMs ? Math.max(0, prepStopMs - prepStartMs) : 0;

  const totalElapsedMins = Math.floor(totalElapsedMs / 60000);
  const waitElapsedMins = Math.floor(waitElapsedMs / 60000);

  const isActive =
    order.orderStatus !== 'completed' && order.orderStatus !== 'cancelled';
  const isWaitingTooLong =
    (order.orderStatus === 'pending' || order.orderStatus === 'accepted') && waitElapsedMins >= 5;
  const isPastEstimate = isActive && totalElapsedMins >= estPrepMins;
  const isDelayed = isActive && (isPastEstimate || isWaitingTooLong);
  const overdueMins = isPastEstimate
    ? Math.max(1, totalElapsedMins - estPrepMins)
    : isWaitingTooLong
    ? Math.max(1, waitElapsedMins - 5)
    : 0;

  return {
    estPrepMins,
    totalElapsedMs,
    waitElapsedMs,
    prepElapsedMs,
    totalElapsedMins,
    isDelayed,
    overdueMins,
  };
};

export const KitchenTicketCard = ({
  order,
  now,
  checkedItems,
  onToggleItemCheck,
  onTransition,
  onCyclePriority,
  reducedMotion = false,
}) => {
  const [confirmReject, setConfirmReject] = useState(false);
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0]);

  const status = order.orderStatus;
  const isPending = status === 'pending';
  const isAccepted = status === 'accepted';
  const isPreparing = status === 'preparing';
  const isReady = status === 'ready';
  const isCompleted = status === 'completed';
  const isCancelled = status === 'cancelled';

  const timers = computeTicketTimers(order, now);
  const priorityMeta = getPriorityMeta(order.priority);
  const PriorityIcon = priorityMeta.Icon;

  const statusCardStyles = {
    pending: 'border-amber-400/80 bg-slate-900 shadow-amber-500/10',
    accepted: 'border-sky-400/80 bg-slate-900 shadow-sky-500/10',
    preparing: 'border-rose-500/90 bg-slate-900 shadow-rose-500/15',
    ready: 'border-emerald-400/90 bg-slate-900 shadow-emerald-500/15',
    completed: 'border-slate-700 bg-slate-900/80',
    cancelled: 'border-rose-900/70 bg-slate-900/60 opacity-80',
  };

  const totalItemCount = (order.items || []).reduce((acc, i) => acc + (i.quantity || 1), 0);

  return (
    <motion.article
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={reducedMotion ? undefined : { opacity: 1, y: 0 }}
      className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-colors shadow-lg ${
        statusCardStyles[status] || 'border-slate-700 bg-slate-900'
      } ${timers.isDelayed ? 'ring-2 ring-rose-500/80' : ''}`}
      aria-label={`Order ${order.id}`}
    >
      <div className="space-y-3">
        {/* Ticket Header */}
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-black text-base sm:text-lg text-white tracking-wide">
                {order.id}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold uppercase ${
                  order.type === 'dine-in'
                    ? 'bg-slate-700 text-slate-100'
                    : 'bg-indigo-600/80 text-white'
                }`}
              >
                {order.type === 'dine-in' ? `Table #${order.tableNumber || '03'}` : 'Takeaway'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-slate-300">
              <span className="font-semibold truncate">{order.customerName}</span>
              <span className="text-slate-500">•</span>
              <span className="text-slate-400 font-medium" title="Order placed time">
                {formatTime(order.createdAt)}
              </span>
            </div>
          </div>

          {/* Priority Pill + Delayed Warning */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onCyclePriority(order.id, priorityMeta.next)}
              title="Click to cycle order priority"
              className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border transition-colors ${priorityMeta.badgeClass}`}
            >
              <PriorityIcon className="w-3 h-3" />
              <span>{priorityMeta.label}</span>
            </button>

            {timers.isDelayed && (
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black animate-pulse">
                <AlertTriangle className="w-3 h-3" />
                <span>DELAYED (+{timers.overdueMins}m)</span>
              </span>
            )}
          </div>
        </div>

        {/* Timers Bar: Waiting Timer, Preparation Timer & Completed Time */}
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between ${
              (isPending || isAccepted) && timers.isDelayed
                ? 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                : 'bg-slate-800/80 border-slate-700 text-slate-200'
            }`}
          >
            <span className="text-slate-400 font-semibold">Wait:</span>
            <span className="font-mono font-bold tabular-nums">
              {formatDurationClock(timers.waitElapsedMs)}
            </span>
          </div>

          {isCompleted ? (
            <div className="px-2.5 py-1.5 rounded-xl border bg-emerald-950/50 border-emerald-500/40 text-emerald-200 flex items-center justify-between">
              <span className="text-emerald-300/80 font-semibold">Done:</span>
              <span className="font-bold tabular-nums">
                {formatTime(order.completedAt || order.createdAt)}
              </span>
            </div>
          ) : isCancelled ? (
            <div className="px-2.5 py-1.5 rounded-xl border bg-rose-950/40 border-rose-500/40 text-rose-200 flex items-center justify-between">
              <span className="text-rose-300/80 font-semibold">Rejected:</span>
              <span className="font-bold">
                {formatTime(order.cancelledAt || order.createdAt)}
              </span>
            </div>
          ) : (
            <div
              className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between ${
                isPreparing && timers.isDelayed
                  ? 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                  : isPreparing
                  ? 'bg-amber-950/50 border-amber-500/50 text-amber-200'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300'
              }`}
            >
              <span className="text-slate-400 font-semibold">Prep:</span>
              <span className="font-mono font-bold tabular-nums">
                {order.preparingStartedAt
                  ? `${formatDurationClock(timers.prepElapsedMs)} / ~${timers.estPrepMins}m`
                  : `Est ~${timers.estPrepMins}m`}
              </span>
            </div>
          )}
        </div>

        {/* Takeaway Pickup Instructions */}
        {order.type === 'takeaway' && order.pickupInstructions && (
          <div className="px-2.5 py-1.5 rounded-xl bg-indigo-950/50 border border-indigo-500/40 text-indigo-200 text-xs font-medium">
            Pickup: {order.pickupInstructions}
          </div>
        )}

        {/* Order-Level Special Instructions Alert */}
        {order.kitchenNotes && (
          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span className="leading-snug font-semibold">Note: {order.kitchenNotes}</span>
          </div>
        )}

        {/* Item Checklist for Kitchen Line */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Items ({totalItemCount})</span>
            {isCompleted && (
              <span className="text-emerald-400">Total Time: {timers.totalElapsedMins}m</span>
            )}
          </div>

          <div className="space-y-1.5">
            {(order.items || []).map((item, idx) => {
              const isChecked = Boolean(checkedItems[`${order.id}-${idx}`]);
              return (
                <button
                  key={`${order.id}-item-${idx}`}
                  type="button"
                  onClick={() => onToggleItemCheck(order.id, idx)}
                  className={`w-full text-left p-2.5 min-h-[44px] rounded-xl border transition-all flex items-start space-x-2.5 ${
                    isChecked
                      ? 'bg-slate-800/40 border-slate-800 text-slate-500 line-through'
                      : 'bg-slate-800/90 border-slate-700 text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-sm font-bold leading-snug">
                      <span className="text-amber-400 font-black mr-1.5">{item.quantity}x</span>
                      <span>{item.name}</span>
                    </div>
                    {Array.isArray(item.addons) && item.addons.length > 0 && (
                      <p className="text-[11px] text-sky-300 mt-0.5">
                        + {item.addons.map((a) => a.name).join(', ')}
                      </p>
                    )}
                    {item.specialInstructions && (
                      <p className="text-[11px] text-amber-300 font-medium mt-0.5">
                        Special: {item.specialInstructions}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Kitchen Touch Action Controls */}
      <div className="mt-4 pt-3 border-t border-slate-800">
        {confirmReject ? (
          <div className="space-y-2 p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/50">
            <p className="text-[11px] font-bold text-rose-200">
              Confirm Reject Ticket #{order.id}?
            </p>
            <select
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              aria-label="Rejection reason"
              className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100"
            >
              {REJECT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmReject(false)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={() => {
                  onTransition(
                    order.id,
                    'cancelled',
                    `Rejected: ${rejectReason}`,
                    'Kitchen KDS',
                    { rejectionReason: rejectReason }
                  );
                  setConfirmReject(false);
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        ) : (
          <>
            {isPending && (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReject(true)}
                  className="col-span-1 min-h-[44px] px-2.5 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-600/50 text-rose-200 font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>Reject Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTransition(order.id, 'accepted', null, 'Kitchen Lead')}
                  className="col-span-2 min-h-[44px] px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-colors shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>Accept Order</span>
                </button>
              </div>
            )}

            {isAccepted && (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReject(true)}
                  className="col-span-1 min-h-[44px] px-2.5 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-600/50 text-rose-200 font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>Reject</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTransition(order.id, 'preparing', null, 'Kitchen Line')}
                  className="col-span-2 min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all shadow-md"
                >
                  <Flame className="w-4 h-4" />
                  <span>Start Preparing</span>
                </button>
              </div>
            )}

            {isPreparing && (
              <button
                type="button"
                onClick={() => onTransition(order.id, 'ready', null, 'Kitchen Pass')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-colors shadow-md"
              >
                <Bell className="w-4 h-4" />
                <span>Mark Ready</span>
              </button>
            )}

            {isReady && (
              <button
                type="button"
                onClick={() => onTransition(order.id, 'completed', null, 'Kitchen Expo')}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-colors border border-slate-500"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Mark Completed</span>
              </button>
            )}

            {isCompleted && (
              <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold py-1">
                <span className="flex items-center space-x-1.5">
                  <ChefHat className="w-4 h-4" />
                  <span>Served & Completed</span>
                </span>
                <span>{formatTime(order.completedAt || order.createdAt)}</span>
              </div>
            )}

            {isCancelled && (
              <div className="text-xs text-rose-300 font-semibold py-1">
                {order.rejectionReason
                  ? `Rejected: ${order.rejectionReason}`
                  : 'Ticket Cancelled'}
              </div>
            )}
          </>
        )}
      </div>
    </motion.article>
  );
};
