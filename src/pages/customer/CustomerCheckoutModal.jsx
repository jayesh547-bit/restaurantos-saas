import React, { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  QrCode,
  CreditCard,
  Banknote,
  Sparkles,
  MapPin,
  UtensilsCrossed,
  ShieldCheck,
  AlertCircle,
  ShoppingBag,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency } from '../../lib/utils';
import { isValidEmail } from '../../utils/validators';

export const CustomerCheckoutModal = ({ isOpen, onClose, onOrderPlacedSuccess }) => {
  const {
    cart,
    cartSubtotal,
    activeDiscount,
    appliedPromo,
    tables,
    activeTableNumber,
    setActiveTableNumber,
    diningMode,
    setDiningMode,
    placeOrder,
    settings,
  } = useRestaurant();

  const [customerName, setCustomerName] = useState('Aarav Singhania');
  const [customerPhone, setCustomerPhone] = useState('+1 (555) 342-9102');
  const [customerEmail, setCustomerEmail] = useState('aarav.s@innovate.co');
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'cash'
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [kitchenNotes, setKitchenNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const tax = (cartSubtotal * settings.taxRate) / 100;
  const serviceFee = diningMode === 'dine-in' ? (cartSubtotal * settings.serviceChargeRate) / 100 : 0;
  const total = Math.max(0, cartSubtotal + tax + serviceFee - activeDiscount);

  const selectedTableObj = tables.find((t) => t.number === activeTableNumber);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!customerName.trim()) newErrors.customerName = 'Name is required';
    if (!customerPhone.trim() || customerPhone.replace(/\D/g, '').length < 7) {
      newErrors.customerPhone = 'Valid phone number is required';
    }
    if (customerEmail.trim() && !isValidEmail(customerEmail)) {
      newErrors.customerEmail = 'Please enter a valid email address';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const createdOrder = await placeOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        type: diningMode,
        tableNumber: diningMode === 'dine-in' ? activeTableNumber : null,
        paymentMethod,
        pickupInstructions: diningMode === 'takeaway' ? pickupInstructions.trim() : '',
        kitchenNotes: kitchenNotes.trim(),
      });

      if (!createdOrder) {
        setErrors({ form: 'Unable to submit order. Please try again.' });
        return;
      }

      try {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#720F2A', '#DB2777', '#A855F7', '#F472B6'],
        });
      } catch {
        // ignore confetti failures in headless environments
      }

      onClose();
      if (onOrderPlacedSuccess) {
        onOrderPlacedSuccess(createdOrder);
      }
    } catch (err) {
      setErrors({ form: err?.message || 'Could not process order. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-burgundy-950/50 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="relative z-10 bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-lavender-200 w-full max-w-lg p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-5"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-lavender-200">
          <div>
            <h3 className="font-extrabold text-xl text-burgundy-950">Checkout (Demo Mode)</h3>
            <p className="text-xs text-brand-textSecondary mt-0.5">
              {cart.reduce((a, b) => a + b.quantity, 0)} items • Total due: {formatCurrency(total)}
              {activeDiscount > 0 && ` (Saved ${formatCurrency(activeDiscount)})`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="p-1.5 rounded-xl hover:bg-lavender-100 text-brand-textSecondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Honest Demo Checkout Banner */}
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold">Simulated Demo Checkout:</strong> Orders are persisted locally to demonstrate the customer ordering and tracking flow. No real payment is processed or charged.
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} className="space-y-4 text-xs sm:text-sm">
          {/* Dining Preference */}
          <div className="space-y-2">
            <label className="block font-bold text-brand-textPrimary uppercase tracking-wider text-xs">
              Order Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDiningMode('dine-in')}
                className={`py-3 px-4 rounded-2xl border font-bold text-xs flex items-center justify-center space-x-2 transition-all ${
                  diningMode === 'dine-in'
                    ? 'bg-burgundy-800 text-white border-burgundy-800 shadow-sm'
                    : 'bg-lavender-50 text-brand-textSecondary border-lavender-200 hover:bg-lavender-100'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span>Dine-In</span>
              </button>

              <button
                type="button"
                onClick={() => setDiningMode('takeaway')}
                className={`py-3 px-4 rounded-2xl border font-bold text-xs flex items-center justify-center space-x-2 transition-all ${
                  diningMode === 'takeaway'
                    ? 'bg-burgundy-800 text-white border-burgundy-800 shadow-sm'
                    : 'bg-lavender-50 text-brand-textSecondary border-lavender-200 hover:bg-lavender-100'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Takeaway Pickup</span>
              </button>
            </div>
          </div>

          {/* Dine-In Table & QR Identification OR Takeaway Pickup Instructions */}
          {diningMode === 'dine-in' ? (
            <div className="p-3.5 bg-lavender-50 rounded-2xl border border-lavender-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="font-bold text-xs text-brand-textPrimary flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-magenta-600" />
                  <span>
                    Table Number #{activeTableNumber}
                    {selectedTableObj ? ` (${selectedTableObj.zone})` : ''}
                  </span>
                </label>
                <span className="inline-flex items-center space-x-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" />
                  <span>QR Table ID</span>
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {tables.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTableNumber(t.number)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      activeTableNumber === t.number
                        ? 'bg-magenta-600 text-white border-magenta-600 shadow-sm'
                        : 'bg-white text-brand-textPrimary border-lavender-200 hover:bg-lavender-100'
                    }`}
                  >
                    #{t.number}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-lavender-50 rounded-2xl border border-lavender-200 space-y-2">
              <label className="block text-xs font-bold text-brand-textPrimary">
                Pickup Instructions
              </label>
              <input
                type="text"
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                placeholder="e.g. Pickup at host counter in 20 mins, pack cutlery & extra napkins..."
                className="w-full px-3.5 py-2 bg-white border border-lavender-200 rounded-xl text-xs focus:outline-none focus:border-magenta-500"
              />
            </div>
          )}

          {/* Customer Information */}
          <div className="space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-brand-textPrimary">
              Customer Information
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-brand-textSecondary mb-1">
                  Full Name <span className="text-magenta-600">*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl text-xs focus:outline-none focus:border-magenta-500"
                  required
                />
                {errors.customerName && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-brand-textSecondary mb-1">
                  Phone Number <span className="text-magenta-600">*</span>
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl text-xs focus:outline-none focus:border-magenta-500"
                  required
                />
                {errors.customerPhone && (
                  <p className="text-[11px] text-rose-600 mt-0.5">{errors.customerPhone}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-brand-textSecondary mb-1">
                Email Address (Optional — for digital receipt)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="guest@domain.com"
                className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl text-xs focus:outline-none focus:border-magenta-500"
              />
              {errors.customerEmail && (
                <p className="text-[11px] text-rose-600 mt-0.5">{errors.customerEmail}</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-brand-textSecondary mb-1">
                Chef / Kitchen Notes (Optional)
              </label>
              <input
                type="text"
                value={kitchenNotes}
                onChange={(e) => setKitchenNotes(e.target.value)}
                placeholder="e.g. Allergy reminder, bring starters first..."
                className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl text-xs focus:outline-none focus:border-magenta-500"
              />
            </div>
          </div>

          {/* Payment Options */}
          <div className="space-y-2 pt-2 border-t border-lavender-100">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-xs text-brand-textPrimary uppercase tracking-wider">
                Payment Option
              </label>
              <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                Demo Gateway Only
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  paymentMethod === 'upi'
                    ? 'border-magenta-500 bg-magenta-50/50 shadow-sm'
                    : 'border-lavender-200 bg-white hover:bg-lavender-50'
                }`}
              >
                <QrCode className="w-5 h-5 mx-auto text-magenta-600 mb-1" />
                <span className="font-bold text-xs block text-brand-textPrimary">UPI (Demo)</span>
                <span className="text-[10px] text-brand-textSecondary">Simulated QR</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  paymentMethod === 'card'
                    ? 'border-burgundy-700 bg-burgundy-50/50 shadow-sm'
                    : 'border-lavender-200 bg-white hover:bg-lavender-50'
                }`}
              >
                <CreditCard className="w-5 h-5 mx-auto text-burgundy-800 mb-1" />
                <span className="font-bold text-xs block text-brand-textPrimary">Online Pay</span>
                <span className="text-[10px] text-brand-textSecondary">Demo Gateway</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  paymentMethod === 'cash'
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                    : 'border-lavender-200 bg-white hover:bg-lavender-50'
                }`}
              >
                <Banknote className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
                <span className="font-bold text-xs block text-brand-textPrimary">Cash</span>
                <span className="text-[10px] text-brand-textSecondary">Pay at Counter</span>
              </button>
            </div>

            {paymentMethod === 'upi' && (
              <div className="p-3.5 bg-lavender-50 rounded-2xl border border-lavender-200 flex items-center space-x-3.5">
                <div className="p-2 bg-white rounded-xl shadow-sm border border-lavender-200 shrink-0">
                  <QRCodeSVG
                    value={`upi://pay?pa=demo.restaurantos@icici&pn=DEMO_ONLY&am=${total.toFixed(2)}&cu=USD`}
                    size={64}
                    fgColor="#720F2A"
                  />
                </div>
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-brand-textPrimary">Simulated UPI QR Code (Demo)</p>
                  <p className="text-[11px] text-brand-textSecondary">No real money is transferred.</p>
                  <p className="text-[10px] text-emerald-700 font-semibold">
                    ✓ Submitting completes demo checkout immediately.
                  </p>
                </div>
              </div>
            )}

            {paymentMethod === 'card' && (
              <div className="p-3.5 bg-lavender-50 rounded-2xl border border-lavender-200 text-xs space-y-1">
                <p className="font-bold text-brand-textPrimary">Online Payment Placeholder (Sandbox)</p>
                <p className="text-[11px] text-brand-textSecondary">
                  Simulated test card authorization. Live Stripe/Razorpay integration connects in Phase 5.
                </p>
              </div>
            )}
          </div>

          {/* Bill Summary Strip */}
          <div className="p-3 bg-lavender-50 rounded-2xl border border-lavender-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax ({settings.taxRate}%) + Service</span>
              <span>{formatCurrency(tax + serviceFee)}</span>
            </div>
            {activeDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Promo ({appliedPromo?.code})</span>
                <span>-{formatCurrency(activeDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between font-black text-sm text-burgundy-950 pt-1 border-t border-lavender-200">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          {errors.form && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-burgundy-900 via-burgundy-800 to-magenta-700 hover:from-burgundy-950 hover:to-magenta-800 text-white font-extrabold text-sm shadow-soft transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>Confirming Demo Order...</span>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-magenta-200" />
                <span>Place Demo Order ({formatCurrency(total)})</span>
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};
