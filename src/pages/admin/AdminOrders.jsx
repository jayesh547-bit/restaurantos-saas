import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Eye,
  CheckCircle,
  Clock,
  ChefHat,
  Printer,
  ShoppingBag,
  Phone,
  Mail,
  User,
  LayoutGrid,
  List,
  CreditCard,
  CheckCircle2,
  CircleDot,
  XCircle,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency, formatTime, formatTimeAgo } from '../../lib/utils';
import { ReceiptModal } from '../../components/common/ReceiptModal';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

const LIFECYCLE_STAGES = [
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
];

const STATUS_BADGES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  accepted: 'bg-blue-50 text-blue-700 border-blue-200',
  preparing: 'bg-purple-50 text-purple-700 border-purple-200',
  ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-gray-100 text-gray-700 border-gray-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PAYMENT_BADGES = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  refunded: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const AdminOrders = () => {
  const { orders, updateOrderStatus, updateOrderNotes, updateOrderPaymentStatus } = useRestaurant();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [viewLayout, setViewLayout] = useState('grid'); // 'grid' | 'table'
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);

  const selectedOrderDetails = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) || null
    : null;

  useEffect(() => {
    if (selectedOrderDetails) {
      setNoteDraft(selectedOrderDetails.kitchenNotes || '');
    }
  }, [selectedOrderId]); // eslint-disable-line react-hooks/exhaustive-deps

  const filterTabs = [
    { id: 'all', label: 'All Orders', count: orders.length },
    { id: 'pending', label: 'Pending', count: orders.filter((o) => o.orderStatus === 'pending').length },
    { id: 'accepted', label: 'Accepted', count: orders.filter((o) => o.orderStatus === 'accepted').length },
    { id: 'preparing', label: 'In Kitchen', count: orders.filter((o) => o.orderStatus === 'preparing').length },
    { id: 'ready', label: 'Ready', count: orders.filter((o) => o.orderStatus === 'ready').length },
    { id: 'completed', label: 'Completed', count: orders.filter((o) => o.orderStatus === 'completed').length },
    { id: 'cancelled', label: 'Cancelled', count: orders.filter((o) => o.orderStatus === 'cancelled').length },
  ];

  const filteredOrders = orders.filter((order) => {
    const matchesFilter = statusFilter === 'all' || order.orderStatus === statusFilter;
    const matchesPayment = paymentFilter === 'all' || order.paymentStatus === paymentFilter;
    const matchesSearch =
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerPhone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.tableNumber && order.tableNumber.includes(searchTerm));
    return matchesFilter && matchesPayment && matchesSearch;
  });

  const getStageIndex = (status) => {
    const idx = LIFECYCLE_STAGES.findIndex((s) => s.key === status);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="space-y-6">
      {/* Header & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Live Order Management
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            Track order timelines, update statuses, verify payments, and print guest bills.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-brand-textSecondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search order ID, diner, table..."
              className="pl-9 pr-4 py-2 bg-white border border-lavender-200 rounded-2xl text-xs sm:text-sm text-brand-textPrimary placeholder-brand-textSecondary/70 focus:outline-none focus:ring-2 focus:ring-magenta-500/30 w-56 sm:w-72 shadow-sm"
            />
          </div>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="Filter by payment status"
            className="px-3 py-2 bg-white border border-lavender-200 rounded-2xl text-xs font-semibold text-brand-textPrimary focus:outline-none shadow-sm"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid Only</option>
            <option value="pending">Payment Pending</option>
            <option value="refunded">Refunded</option>
          </select>

          <div className="bg-white p-1 rounded-2xl border border-lavender-200 flex items-center shadow-sm">
            <button
              type="button"
              onClick={() => setViewLayout('grid')}
              title="Card Grid View"
              className={`p-1.5 rounded-xl transition-colors ${
                viewLayout === 'grid' ? 'bg-burgundy-800 text-white' : 'text-brand-textSecondary hover:bg-lavender-100'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('table')}
              title="Table Listing View"
              className={`p-1.5 rounded-xl transition-colors ${
                viewLayout === 'table' ? 'bg-burgundy-800 text-white' : 'text-brand-textSecondary hover:bg-lavender-100'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
        {filterTabs.map((tab) => {
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                isActive
                  ? 'bg-burgundy-800 text-white shadow-sm'
                  : 'bg-white text-brand-textSecondary hover:bg-lavender-100 border border-lavender-200'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-lavender-100 text-brand-textSecondary'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-lavender-200 shadow-sm">
          <ShoppingBag className="w-12 h-12 text-lavender-300 mx-auto mb-3" />
          <h3 className="font-bold text-base text-brand-textPrimary">No orders found</h3>
          <p className="text-xs text-brand-textSecondary mt-1">
            There are no orders matching "{statusFilter}" or search "{searchTerm}".
          </p>
        </div>
      ) : viewLayout === 'table' ? (
        <div className="bg-white rounded-3xl border border-lavender-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-lavender-50 border-b border-lavender-200 text-brand-textSecondary font-bold text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Order ID</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Type / Table</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-lavender-50/50 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 font-extrabold text-burgundy-950">
                      {order.id}
                      <span className="block text-[10px] font-normal text-brand-textSecondary">
                        {formatTimeAgo(order.createdAt)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-brand-textPrimary">{order.customerName}</p>
                      <p className="text-[11px] text-brand-textSecondary">{order.customerPhone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-burgundy-900">
                      {order.type === 'dine-in' ? `Table ${order.tableNumber || '0'}` : 'Takeaway'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-brand-textSecondary max-w-[200px] truncate">
                      {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          PAYMENT_BADGES[order.paymentStatus] || PAYMENT_BADGES.paid
                        }`}
                      >
                        {order.paymentMethod} • {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          STATUS_BADGES[order.orderStatus]
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-black text-burgundy-950">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="px-2.5 py-1 rounded-xl bg-lavender-100 hover:bg-burgundy-800 hover:text-white text-burgundy-900 text-xs font-bold transition-colors"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(order)}
                        className="p-1.5 rounded-xl text-brand-textSecondary hover:bg-lavender-100"
                        title="Print Bill"
                      >
                        <Printer className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOrders.map((order) => {
            const isPending = order.orderStatus === 'pending';
            const isAccepted = order.orderStatus === 'accepted';
            const isPreparing = order.orderStatus === 'preparing';
            const isReady = order.orderStatus === 'ready';
            const isCompleted = order.orderStatus === 'completed';

            return (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -2 }}
                className={`bg-white rounded-3xl p-5 border transition-all shadow-sm hover:shadow-md flex flex-col justify-between ${
                  isPending ? 'border-amber-300 ring-2 ring-amber-100' : 'border-lavender-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-lavender-100">
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-sm text-burgundy-950">{order.id}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-lavender-100 text-burgundy-900">
                        {order.type === 'dine-in' ? `Table ${order.tableNumber || '0'}` : 'Takeaway'}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          PAYMENT_BADGES[order.paymentStatus] || PAYMENT_BADGES.paid
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          STATUS_BADGES[order.orderStatus]
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-brand-textPrimary">{order.customerName}</p>
                      <p className="text-[11px] text-brand-textSecondary">{order.customerPhone}</p>
                    </div>
                    <div className="text-right text-[11px] text-brand-textSecondary">
                      <p className="flex items-center space-x-1 justify-end">
                        <Clock className="w-3 h-3" />
                        <span>{formatTime(order.createdAt)}</span>
                      </p>
                      <p>{formatTimeAgo(order.createdAt)}</p>
                    </div>
                  </div>

                  <div className="mt-3.5 space-y-1.5 p-3 bg-lavender-50/70 rounded-2xl border border-lavender-100 text-xs">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-start">
                        <span className="text-brand-textPrimary truncate flex-1 pr-2">
                          <strong className="text-burgundy-900">{item.quantity}x</strong> {item.name}
                        </span>
                        <span className="font-semibold text-brand-textSecondary shrink-0">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                    {order.kitchenNotes && (
                      <p className="text-[10px] text-magenta-700 italic pt-1 border-t border-lavender-200 mt-1">
                        Kitchen Note: {order.kitchenNotes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-lavender-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-brand-textSecondary block uppercase font-medium">
                        Total ({order.paymentMethod?.toUpperCase()})
                      </span>
                      <span className="font-extrabold text-base text-burgundy-950">
                        {formatCurrency(order.total)}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        title="Order Details & Timeline"
                        className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-burgundy-900 bg-lavender-100 hover:bg-lavender-200 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(order)}
                        title="Print Guest Bill"
                        className="p-2 rounded-xl text-brand-textSecondary hover:text-burgundy-950 hover:bg-lavender-100 transition-colors"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {isPending && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'cancelled', 'Rejected by Host', 'Admin Console')}
                          className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition-colors"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'accepted', null, 'Admin Console')}
                          className="px-3 py-2 rounded-xl bg-burgundy-800 text-white text-xs font-bold hover:bg-burgundy-900 transition-colors shadow-sm"
                        >
                          Accept Order
                        </button>
                      </>
                    )}

                    {isAccepted && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'preparing', null, 'Kitchen Dispatch')}
                        className="col-span-2 px-3 py-2 rounded-xl bg-gradient-to-r from-purple-800 to-indigo-700 text-white text-xs font-bold hover:opacity-90 transition-opacity flex items-center justify-center space-x-1.5 shadow-sm"
                      >
                        <ChefHat className="w-4 h-4" />
                        <span>Send to Kitchen (Start Prep)</span>
                      </button>
                    )}

                    {isPreparing && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'ready', null, 'Kitchen Pass')}
                        className="col-span-2 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center space-x-1.5 shadow-sm"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Mark Ready for Serving</span>
                      </button>
                    )}

                    {isReady && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'completed', null, 'Floor Lead')}
                        className="col-span-2 px-3 py-2 rounded-xl bg-burgundy-950 text-white text-xs font-bold hover:bg-black transition-colors flex items-center justify-center space-x-1.5 shadow-sm"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Mark Completed & Settle</span>
                      </button>
                    )}

                    {(isCompleted || order.orderStatus === 'cancelled') && (
                      <div className="col-span-2 text-center py-1 text-xs text-brand-textSecondary font-medium">
                        Order Lifecycle Finalized
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Rich Order Detail Modal */}
      <Modal
        isOpen={Boolean(selectedOrderDetails)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrderDetails ? `Order Details — ${selectedOrderDetails.id}` : ''}
        subtitle={
          selectedOrderDetails
            ? `Placed ${new Date(selectedOrderDetails.createdAt).toLocaleString()}`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        {selectedOrderDetails && (
          <div className="space-y-5 text-xs sm:text-sm">
            {/* Customer & Payment Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 bg-lavender-50 rounded-2xl border border-lavender-200/80 space-y-1.5 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-textSecondary">
                  Customer Information
                </span>
                <div className="flex items-center space-x-2 font-bold text-sm text-brand-textPrimary pt-0.5">
                  <User className="w-4 h-4 text-burgundy-800" />
                  <span>{selectedOrderDetails.customerName}</span>
                </div>
                <p className="text-brand-textSecondary flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{selectedOrderDetails.customerPhone}</span>
                </p>
                <p className="text-brand-textSecondary flex items-center space-x-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{selectedOrderDetails.customerEmail}</span>
                </p>
                <p className="pt-1 font-semibold text-magenta-700">
                  {selectedOrderDetails.type === 'dine-in'
                    ? `Dine-In • Table ${selectedOrderDetails.tableNumber}`
                    : 'Takeaway Order'}
                </p>
              </div>

              <div className="p-4 bg-lavender-50 rounded-2xl border border-lavender-200/80 space-y-2.5 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-textSecondary">
                  Payment & Settlement
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-brand-textSecondary flex items-center space-x-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-burgundy-800" />
                    <span>Method:</span>
                  </span>
                  <strong className="uppercase text-brand-textPrimary">{selectedOrderDetails.paymentMethod}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-brand-textSecondary">Payment Status:</span>
                  <select
                    value={selectedOrderDetails.paymentStatus}
                    onChange={(e) => updateOrderPaymentStatus(selectedOrderDetails.id, e.target.value)}
                    className="px-2.5 py-1 rounded-xl bg-white border border-lavender-200 text-xs font-bold text-burgundy-950 focus:outline-none"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-lavender-200">
                  <span className="text-brand-textSecondary">Total Amount:</span>
                  <strong className="text-base font-black text-burgundy-950">
                    {formatCurrency(selectedOrderDetails.total)}
                  </strong>
                </div>
              </div>
            </div>

            {/* 5-Stage Visual Order Timeline */}
            <div className="p-4 rounded-2xl bg-white border border-lavender-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-brand-textSecondary">
                  Order Progress & Timeline
                </h4>
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      STATUS_BADGES[selectedOrderDetails.orderStatus]
                    }`}
                  >
                    {selectedOrderDetails.orderStatus}
                  </span>
                  {selectedOrderDetails.orderStatus !== 'cancelled' &&
                    selectedOrderDetails.orderStatus !== 'completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateOrderStatus(selectedOrderDetails.id, 'cancelled', 'Cancelled from Admin Modal', 'Admin Console')
                        }
                        className="text-[11px] font-bold text-rose-600 hover:underline flex items-center space-x-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    )}
                </div>
              </div>

              {selectedOrderDetails.orderStatus !== 'cancelled' && (
                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  {LIFECYCLE_STAGES.map((stage, idx) => {
                    const currentIdx = getStageIndex(selectedOrderDetails.orderStatus);
                    const done = idx <= currentIdx;
                    return (
                      <button
                        key={stage.key}
                        type="button"
                        onClick={() => updateOrderStatus(selectedOrderDetails.id, stage.key, null, 'Admin Modal')}
                        className="text-center group"
                      >
                        <div
                          className={`h-2 rounded-full mb-1.5 transition-all ${
                            done
                              ? 'bg-gradient-to-r from-burgundy-800 to-magenta-600'
                              : 'bg-lavender-200 group-hover:bg-lavender-300'
                          }`}
                        />
                        <span
                          className={`text-[10px] font-bold block ${
                            done ? 'text-burgundy-950' : 'text-brand-textSecondary'
                          }`}
                        >
                          {stage.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="pt-2 border-t border-lavender-100 space-y-2.5 max-h-40 overflow-y-auto">
                {(selectedOrderDetails.timeline && selectedOrderDetails.timeline.length > 0
                  ? selectedOrderDetails.timeline
                  : [
                      {
                        status: selectedOrderDetails.orderStatus,
                        label: 'Order logged on terminal',
                        timestamp: selectedOrderDetails.createdAt,
                        actor: 'System',
                      },
                    ]
                ).map((entry, idx) => (
                  <div key={idx} className="flex items-start space-x-2.5 text-xs">
                    <div className="mt-0.5 text-magenta-600 shrink-0">
                      {idx === 0 ? (
                        <CircleDot className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-brand-textPrimary">{entry.label}</p>
                      <p className="text-[10px] text-brand-textSecondary">
                        {formatTime(entry.timestamp)} • by {entry.actor || 'Staff'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Editable Kitchen Notes */}
            <div className="p-3.5 bg-lavender-50 rounded-2xl border border-lavender-200 space-y-2 text-xs">
              <label className="font-bold text-brand-textPrimary block">Kitchen Instructions / Notes</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Add prep note for kitchen staff..."
                  className="flex-1 px-3 py-1.5 bg-white border border-lavender-200 rounded-xl text-xs focus:outline-none focus:border-magenta-500"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => updateOrderNotes(selectedOrderDetails.id, noteDraft)}
                >
                  Save Note
                </Button>
              </div>
            </div>

            {/* Ordered Items */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-brand-textSecondary">
                Ordered Items ({selectedOrderDetails.items.reduce((a, b) => a + b.quantity, 0)})
              </h4>
              {selectedOrderDetails.items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white border border-lavender-200 rounded-xl flex justify-between items-center text-xs"
                >
                  <div>
                    <p className="font-bold text-brand-textPrimary">
                      <span className="text-burgundy-800 mr-1">{item.quantity}x</span> {item.name}
                    </p>
                    {item.specialInstructions && (
                      <p className="text-[11px] text-brand-textSecondary italic mt-0.5">
                        Note: {item.specialInstructions}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold text-brand-textPrimary">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Financials */}
            <div className="p-3.5 bg-lavender-50 rounded-2xl space-y-1 text-xs border border-lavender-200">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(selectedOrderDetails.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (5%)</span>
                <span>{formatCurrency(selectedOrderDetails.tax)}</span>
              </div>
              <div className="flex justify-between">
                <span>Service Fee</span>
                <span>{formatCurrency(selectedOrderDetails.serviceFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-burgundy-950 pt-1.5 border-t border-lavender-200">
                <span>Total Settled</span>
                <span>{formatCurrency(selectedOrderDetails.total)}</span>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-lavender-100">
              <Button variant="ghost" size="sm" onClick={() => setSelectedOrderId(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={Printer}
                onClick={() => {
                  setReceiptOrder(selectedOrderDetails);
                  setSelectedOrderId(null);
                }}
              >
                Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {receiptOrder && <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />}
    </div>
  );
};
