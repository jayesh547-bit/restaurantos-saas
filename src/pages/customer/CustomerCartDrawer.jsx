import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShoppingBag,
  X,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Tag,
  Utensils,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency } from '../../lib/utils';

export const CustomerCartDrawer = ({ isOpen, onClose, onProceedToCheckout }) => {
  const {
    cart,
    cartSubtotal,
    appliedPromo,
    activeDiscount,
    applyPromoCode,
    removePromoCode,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    settings,
    diningMode,
  } = useRestaurant();

  const [promoInput, setPromoInput] = useState(appliedPromo?.code || '');
  const [promoMessage, setPromoMessage] = useState('');
  const [promoValid, setPromoValid] = useState(Boolean(appliedPromo));

  if (!isOpen) return null;

  const tax = (cartSubtotal * settings.taxRate) / 100;
  const serviceFee = diningMode === 'dine-in' ? (cartSubtotal * settings.serviceChargeRate) / 100 : 0;
  const total = Math.max(0, cartSubtotal + tax + serviceFee - activeDiscount);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoValid(res.valid);
    setPromoMessage(res.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-burgundy-950/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0"
      />

      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between"
      >
        {/* Header */}
        <div className="p-5 border-b border-lavender-200 flex items-center justify-between bg-lavender-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-burgundy-800 text-white flex items-center justify-center shadow-sm">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-burgundy-950">Your Dining Cart</h3>
              <p className="text-xs text-brand-textSecondary">
                {cart.reduce((a, b) => a + b.quantity, 0)} items selected
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="p-2 rounded-xl text-brand-textSecondary hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Clear Cart"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="p-2 rounded-xl text-brand-textSecondary hover:bg-lavender-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {cart.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-lavender-100 text-lavender-400 flex items-center justify-center mx-auto">
                <Utensils className="w-8 h-8" />
              </div>
              <p className="font-bold text-base text-brand-textPrimary">Your cart is empty</p>
              <p className="text-xs text-brand-textSecondary max-w-xs mx-auto">
                Explore our wood-fired pizzas, artisanal starters, and chef mains to add dishes.
              </p>
            </div>
          ) : (
            cart.map((item) => {
              const key = item.cartKey || item.id;
              return (
                <motion.div
                  key={key}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3.5 rounded-2xl bg-lavender-50/70 border border-lavender-200/90 flex items-start space-x-3"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 rounded-xl object-cover border border-lavender-200 shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-xs sm:text-sm text-brand-textPrimary truncate">
                        {item.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => removeFromCart(key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-brand-textSecondary hover:text-rose-600 p-0.5 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs font-black text-burgundy-900 mt-0.5">
                      {formatCurrency(item.price)}
                    </p>

                    {item.addons?.length > 0 && (
                      <p className="text-[10px] text-magenta-700 font-medium mt-0.5">
                        + {item.addons.map((a) => a.name).join(', ')}
                      </p>
                    )}

                    {item.specialInstructions && (
                      <p className="text-[10px] text-brand-textSecondary italic mt-0.5 truncate">
                        "{item.specialInstructions}"
                      </p>
                    )}

                    {/* Quantity Controls */}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center space-x-2 bg-white p-1 rounded-xl border border-lavender-200 shadow-sm">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-6 h-6 rounded-lg bg-lavender-100 hover:bg-lavender-200 text-burgundy-900 font-bold flex items-center justify-center text-xs"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold text-xs text-brand-textPrimary">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-6 h-6 rounded-lg bg-burgundy-800 hover:bg-burgundy-900 text-white font-bold flex items-center justify-center text-xs"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-black text-burgundy-950">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Footer & Breakdown */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-lavender-200 bg-white space-y-4 shadow-elevated">
            <form onSubmit={handleApplyPromo} className="flex space-x-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-brand-textSecondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo Code (try AURA10 or VIP5)"
                  className="w-full pl-8 pr-3 py-2 bg-lavender-50 border border-lavender-200 rounded-xl text-xs uppercase tracking-wider focus:outline-none focus:border-magenta-500"
                />
              </div>
              {appliedPromo ? (
                <button
                  type="button"
                  onClick={() => {
                    removePromoCode();
                    setPromoInput('');
                    setPromoMessage('');
                    setPromoValid(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-lavender-100 hover:bg-lavender-200 text-burgundy-900 font-bold text-xs"
                >
                  Apply
                </button>
              )}
            </form>

            {(promoMessage || appliedPromo) && (
              <p className={`text-[11px] font-semibold ${promoValid || appliedPromo ? 'text-emerald-700' : 'text-rose-600'}`}>
                {appliedPromo ? `✓ ${appliedPromo.label} (${appliedPromo.code})` : promoMessage}
              </p>
            )}

            <div className="space-y-1.5 text-xs text-brand-textSecondary border-t border-lavender-100 pt-3">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-medium text-brand-textPrimary">{formatCurrency(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax ({settings.taxRate}%)</span>
                <span className="font-medium text-brand-textPrimary">{formatCurrency(tax)}</span>
              </div>
              {diningMode === 'dine-in' && (
                <div className="flex justify-between">
                  <span>Dine-In Service Fee ({settings.serviceChargeRate}%)</span>
                  <span className="font-medium text-brand-textPrimary">{formatCurrency(serviceFee)}</span>
                </div>
              )}
              {activeDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Discount ({appliedPromo?.code})</span>
                  <span>-{formatCurrency(activeDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-burgundy-950 pt-2 border-t border-lavender-200">
                <span>Final Total</span>
                <span className="text-burgundy-900">{formatCurrency(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-burgundy-900 via-burgundy-800 to-magenta-700 hover:from-burgundy-950 hover:to-magenta-800 text-white font-extrabold text-sm shadow-soft transition-all flex items-center justify-between group active:scale-[0.98]"
            >
              <span>Continue to Checkout</span>
              <div className="flex items-center space-x-2">
                <span>{formatCurrency(total)}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
