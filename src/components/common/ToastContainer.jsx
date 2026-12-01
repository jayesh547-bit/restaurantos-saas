import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Bell, X } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';

export const ToastContainer = () => {
  const { notifications, dismissNotification } = useRestaurant();
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      className="fixed top-4 right-4 left-4 sm:left-auto sm:top-auto sm:bottom-6 sm:right-6 z-50 flex flex-col space-y-3 sm:max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {notifications.map((n) => {
          const isSuccess = n.type === 'success';
          const isWarning = n.type === 'warning';

          return (
            <motion.div
              key={n.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20, scale: 0.95 }}
              animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -20, scale: 0.9 }}
              transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.25, ease: 'easeOut' }}
              className="pointer-events-auto bg-white/95 backdrop-blur-md border border-purple-100 rounded-2xl shadow-elevated p-4 flex items-start space-x-3 text-sm"
            >
              <div
                className={`p-2 rounded-xl mt-0.5 shrink-0 ${
                  isSuccess
                    ? 'bg-emerald-50 text-emerald-600'
                    : isWarning
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-burgundy-50 text-burgundy-700'
                }`}
              >
                {isSuccess ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : isWarning ? (
                  <AlertCircle className="w-5 h-5" />
                ) : (
                  <Bell className="w-5 h-5" />
                )}
              </div>
              <div className="flex-1 pr-1 min-w-0">
                <p className="font-semibold text-brand-textPrimary">{n.title}</p>
                <p className="text-xs text-brand-textSecondary mt-0.5 leading-relaxed">{n.message}</p>
              </div>
              {dismissNotification && (
                <button
                  type="button"
                  onClick={() => dismissNotification(n.id)}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-lg text-brand-textSecondary hover:text-brand-textPrimary hover:bg-lavender-100 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
