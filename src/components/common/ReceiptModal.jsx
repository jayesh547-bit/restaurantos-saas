import React from 'react';
import { motion } from 'framer-motion';
import { X, Printer, CheckCircle, Sparkles, ReceiptText } from 'lucide-react';
import { formatCurrency, formatTime } from '../../lib/utils';
import { useRestaurant } from '../../context/RestaurantContext';

export const ReceiptModal = ({ order, onClose }) => {
  const { settings } = useRestaurant();

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy-950/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl border border-lavender-200 w-full max-w-md overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Receipt Header Actions */}
        <div className="bg-lavender-100/90 p-4 border-b border-lavender-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ReceiptText className="w-5 h-5 text-burgundy-800" />
            <span className="font-bold text-sm text-burgundy-950">Official Dining Bill</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-lavender-200 text-burgundy-900 text-xs font-semibold hover:bg-lavender-50 transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-lavender-200 text-brand-textSecondary transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div id="printable-receipt" className="p-6 overflow-y-auto space-y-5 bg-white text-brand-textPrimary font-sans">
          {/* Brand & Address */}
          <div className="text-center pb-4 border-b border-dashed border-lavender-300">
            <h2 className="text-xl font-extrabold tracking-tight text-burgundy-950">
              {settings.restaurantName}
            </h2>
            <p className="text-xs text-brand-textSecondary mt-0.5">
              {settings.tagline}
            </p>
            <p className="text-[11px] text-brand-textSecondary/80 mt-1">
              450 Grand Culinary Ave, Suite 100 • Tel: +1 (555) 880-9210
            </p>
            <div className="mt-2 inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              <CheckCircle className="w-3 h-3" />
              <span>PAID & SETTLED</span>
            </div>
          </div>

          {/* Ticket Metadata */}
          <div className="grid grid-cols-2 gap-2 text-xs py-2 border-b border-lavender-200">
            <div>
              <span className="text-brand-textSecondary">Order ID:</span>
              <p className="font-bold text-brand-textPrimary">{order.id}</p>
            </div>
            <div className="text-right">
              <span className="text-brand-textSecondary">Date & Time:</span>
              <p className="font-medium text-brand-textPrimary">
                {new Date(order.createdAt).toLocaleDateString()} {formatTime(order.createdAt)}
              </p>
            </div>
            <div>
              <span className="text-brand-textSecondary">Diner / Guest:</span>
              <p className="font-semibold text-brand-textPrimary">{order.customerName}</p>
            </div>
            <div className="text-right">
              <span className="text-brand-textSecondary">Table / Type:</span>
              <p className="font-semibold text-magenta-700 uppercase">
                {order.type === 'dine-in' ? `Table ${order.tableNumber || '--'}` : 'Takeaway Order'}
              </p>
            </div>
          </div>

          {/* Itemized Line Items */}
          <div className="space-y-3">
            <div className="flex justify-between text-xs font-bold text-brand-textSecondary uppercase tracking-wider pb-1 border-b border-lavender-200">
              <span>Item Description</span>
              <span>Amount</span>
            </div>
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start text-xs">
                <div className="flex-1 pr-3">
                  <p className="font-semibold text-brand-textPrimary">
                    <span className="text-burgundy-700 mr-1.5">{item.quantity}x</span>
                    {item.name}
                  </p>
                  {item.specialInstructions && (
                    <p className="text-[10px] text-brand-textSecondary italic mt-0.5">
                      Note: {item.specialInstructions}
                    </p>
                  )}
                </div>
                <span className="font-medium text-brand-textPrimary shrink-0">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Financial Breakdown */}
          <div className="pt-3 border-t border-dashed border-lavender-300 space-y-1.5 text-xs">
            <div className="flex justify-between text-brand-textSecondary">
              <span>Item Subtotal</span>
              <span className="font-medium text-brand-textPrimary">{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-brand-textSecondary">
              <span>State & Dining Tax (5%)</span>
              <span className="font-medium text-brand-textPrimary">{formatCurrency(order.tax)}</span>
            </div>
            {order.serviceFee > 0 && (
              <div className="flex justify-between text-brand-textSecondary">
                <span>Hospitality Service Charge (5%)</span>
                <span className="font-medium text-brand-textPrimary">{formatCurrency(order.serviceFee)}</span>
              </div>
            )}
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Promotional Discount</span>
                <span>-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-burgundy-950 pt-2 border-t border-lavender-200">
              <span>Total Amount</span>
              <span className="text-burgundy-900">{formatCurrency(order.total)}</span>
            </div>
          </div>

          {/* Payment & Footer */}
          <div className="p-3 bg-lavender-50 rounded-2xl text-[11px] space-y-1 border border-lavender-200/80">
            <div className="flex justify-between">
              <span className="text-brand-textSecondary">Payment Tender:</span>
              <span className="font-semibold text-brand-textPrimary uppercase">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-brand-textSecondary">Kitchen Prep Status:</span>
              <span className="font-semibold text-magenta-700 capitalize">{order.orderStatus}</span>
            </div>
          </div>

          <div className="text-center pt-2 text-[11px] text-brand-textSecondary">
            <p>Thank you for dining at AURA!</p>
            <p className="text-[10px] text-brand-textSecondary/60 mt-0.5">Powered by AURA Dining SaaS Platform</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
