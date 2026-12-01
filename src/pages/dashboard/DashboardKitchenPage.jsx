import React from 'react';
import { ChefHat, ExternalLink, Clock, Flame, CheckCircle, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ROUTES } from '../../constants/routes';
import { Button } from '../../components/ui/Button';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatTimeAgo } from '../../lib/utils';

export const DashboardKitchenPage = () => {
  const { activeOrders, updateOrderStatus } = useRestaurant();

  const pendingCount = activeOrders.filter((o) => o.orderStatus === 'pending').length;
  const preparingCount = activeOrders.filter((o) => o.orderStatus === 'preparing').length;
  const readyCount = activeOrders.filter((o) => o.orderStatus === 'ready').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200 shrink-0">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
              Kitchen Queue & Display Monitor
            </h2>
            <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
              {pendingCount} pending • {preparingCount} cooking • {readyCount} ready at pass
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to={ROUTES.KITCHEN} target="_blank">
            <Button variant="magenta" size="md" rightIcon={ExternalLink}>
              Open Fullscreen KDS
            </Button>
          </Link>
        </div>
      </div>

      {/* Live Kitchen Queue Cards */}
      {activeOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-lavender-200 shadow-sm">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h3 className="font-bold text-base text-brand-textPrimary">Kitchen Queue Clear</h3>
          <p className="text-xs text-brand-textSecondary mt-1">
            All active culinary tickets have been prepared and served.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeOrders.map((order) => {
            const isPending = order.orderStatus === 'pending';
            const isAccepted = order.orderStatus === 'accepted';
            const isPreparing = order.orderStatus === 'preparing';
            const isReady = order.orderStatus === 'ready';

            return (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-white rounded-3xl p-5 border shadow-sm flex flex-col justify-between ${
                  isPreparing ? 'border-purple-300 ring-2 ring-purple-100' : 'border-lavender-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-lavender-100">
                    <div className="flex items-center space-x-2">
                      <span className="font-black text-sm text-burgundy-950">{order.id}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-lavender-100 text-burgundy-900 text-xs font-bold">
                        {order.type === 'dine-in' ? `Table ${order.tableNumber}` : 'Takeaway'}
                      </span>
                    </div>
                    <span className="text-[11px] text-brand-textSecondary flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{formatTimeAgo(order.createdAt)}</span>
                    </span>
                  </div>

                  <p className="text-xs font-bold text-brand-textPrimary mt-3">{order.customerName}</p>

                  <div className="mt-2.5 space-y-1.5 p-3 bg-lavender-50/70 rounded-2xl border border-lavender-100 text-xs">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          <strong className="text-burgundy-900">{item.quantity}x</strong> {item.name}
                        </span>
                      </div>
                    ))}
                    {order.kitchenNotes && (
                      <p className="text-[10px] text-magenta-700 italic pt-1 border-t border-lavender-200 mt-1">
                        Note: {order.kitchenNotes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-lavender-100">
                  {isPending && (
                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="col-span-1 !border-rose-200 !text-rose-700 hover:!bg-rose-50"
                        onClick={() =>
                          updateOrderStatus(order.id, 'cancelled', 'Rejected from Kitchen Monitor', 'Kitchen Lead')
                        }
                      >
                        Reject
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        className="col-span-2"
                        onClick={() => updateOrderStatus(order.id, 'accepted', null, 'Kitchen Lead')}
                      >
                        Accept Order
                      </Button>
                    </div>
                  )}
                  {isAccepted && (
                    <Button
                      variant="magenta"
                      size="sm"
                      leftIcon={Flame}
                      className="w-full"
                      onClick={() => updateOrderStatus(order.id, 'preparing', null, 'Kitchen Line')}
                    >
                      Start Preparing
                    </Button>
                  )}
                  {isPreparing && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={Bell}
                      className="w-full !bg-emerald-600 hover:!bg-emerald-700"
                      onClick={() => updateOrderStatus(order.id, 'ready', null, 'Kitchen Pass')}
                    >
                      Mark Ready
                    </Button>
                  )}
                  {isReady && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={CheckCircle}
                      className="w-full"
                      onClick={() => updateOrderStatus(order.id, 'completed', null, 'Floor Runner')}
                    >
                      Mark Completed
                    </Button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
