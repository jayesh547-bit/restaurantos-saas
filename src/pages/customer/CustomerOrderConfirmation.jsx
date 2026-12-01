import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ArrowRight,
  MapPin,
  ShoppingBag,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { ROUTES } from '../../constants/routes';
import { useState } from 'react';

export const CustomerOrderConfirmation = ({ order, onBackToMenu, onTrackInline }) => {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const trackUrl = order.trackingToken
    ? `${ROUTES.getTrackUrl(order.id)}?token=${encodeURIComponent(order.trackingToken)}`
    : ROUTES.getTrackUrl(order.id);

  const handleCopyId = () => {
    navigator.clipboard?.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 24, stiffness: 280 }}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-lavender-200 shadow-elevated text-center space-y-5 relative overflow-hidden"
      >
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-magenta-500/10 blur-2xl pointer-events-none" />

        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.1 }}
          className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center mx-auto shadow-lg"
        >
          <CheckCircle2 className="w-9 h-9" />
        </motion.div>

        <div>
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Demo Order Confirmed</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-burgundy-950 mt-2">
            Thank You, {order.customerName}!
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-1">
            Your order has been generated in demo mode and queued for kitchen preparation.
          </p>
        </div>

        {/* Unique Order ID & Estimated Prep Time */}
        <div className="grid grid-cols-2 gap-3 text-left">
          <div className="p-4 rounded-2xl bg-lavender-50 border border-lavender-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-textSecondary block">
              Order Number
            </span>
            <div className="flex items-center justify-between mt-1">
              <strong className="text-base sm:text-lg font-black text-burgundy-950">{order.id}</strong>
              <button
                type="button"
                onClick={handleCopyId}
                title="Copy Order ID"
                className="p-1.5 rounded-lg bg-white border border-lavender-200 text-brand-textSecondary hover:text-burgundy-900"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-lavender-50 border border-lavender-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-textSecondary block">
              Estimated Prep Time
            </span>
            <div className="flex items-center space-x-1.5 mt-1 text-magenta-700">
              <Clock className="w-4 h-4 shrink-0" />
              <strong className="text-base sm:text-lg font-black">
                ~{order.estimatedPrepMinutes || 18} mins
              </strong>
            </div>
          </div>
        </div>

        {/* Service Details */}
        <div className="p-3.5 rounded-2xl bg-lavender-50/70 border border-lavender-200 flex items-center justify-between text-xs">
          <span className="flex items-center space-x-1.5 font-semibold text-brand-textPrimary">
            {order.type === 'dine-in' ? (
              <>
                <MapPin className="w-4 h-4 text-magenta-600" />
                <span>Dine-In • Table #{order.tableNumber}</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4 text-burgundy-800" />
                <span>Takeaway Pickup</span>
              </>
            )}
          </span>
          <span className="font-bold uppercase text-emerald-700">
            {order.paymentMethod} ({order.paymentStatus})
          </span>
        </div>

        {/* Order Summary */}
        <div className="text-left p-4 rounded-2xl border border-lavender-200 space-y-2.5">
          <h4 className="font-bold text-xs uppercase tracking-wider text-brand-textSecondary">
            Order Summary
          </h4>
          <div className="space-y-1.5 text-xs">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start">
                <div className="pr-2">
                  <span className="font-semibold text-brand-textPrimary">
                    <strong className="text-burgundy-800 mr-1">{item.quantity}x</strong>
                    {item.name}
                  </span>
                  {item.addons?.length > 0 && (
                    <span className="block text-[10px] text-magenta-700">
                      + {item.addons.map((a) => a.name).join(', ')}
                    </span>
                  )}
                </div>
                <span className="font-bold text-brand-textPrimary shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-lavender-100 space-y-1 text-xs text-brand-textSecondary">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax & Service</span>
              <span>{formatCurrency((order.tax || 0) + (order.serviceFee || 0))}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Discount</span>
                <span>-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-black text-burgundy-950 pt-1 border-t border-lavender-200">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons with Tracking Route Link */}
        <div className="space-y-2.5 pt-1">
          <Link
            to={trackUrl}
            onClick={() => {
              if (onTrackInline) onTrackInline(order.id);
            }}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-burgundy-900 via-burgundy-800 to-magenta-700 hover:from-burgundy-950 hover:to-magenta-800 text-white font-extrabold text-sm shadow-soft transition-all flex items-center justify-center space-x-2"
          >
            <span>Track Live Order ({trackUrl})</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={onBackToMenu}
            className="w-full py-2.5 px-4 rounded-2xl bg-lavender-100 hover:bg-lavender-200 text-burgundy-900 font-bold text-xs transition-colors"
          >
            Order More Items from Menu
          </button>
        </div>
      </motion.div>
    </div>
  );
};
