import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Phone,
  Mail,
  Award,
  ChevronRight,
  Heart,
  Plus,
  ShoppingBag,
  Clock,
  Receipt,
  Printer,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { customerService } from '../../services/customerService';
import { formatCurrency, formatTimeAgo } from '../../lib/utils';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';
import { ReceiptModal } from '../../components/common/ReceiptModal';

export const AdminCustomers = () => {
  const { customers, orders, addCustomer, updateCustomer } = useRestaurant();
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [sortBy, setSortBy] = useState('spend'); // 'spend' | 'orders' | 'name'
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    tier: 'Silver',
    dietaryPreference: 'Standard',
    favoriteDish: '',
    notes: '',
  });
  const [formErrors, setFormErrors] = useState({});

  const selectedCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) || null
    : null;

  const filteredCustomers = customers
    .filter((cust) => {
      const matchesTier =
        tierFilter === 'all' || cust.tier.toLowerCase().includes(tierFilter.toLowerCase());
      const matchesSearch =
        cust.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cust.phone.includes(searchTerm) ||
        (cust.email && cust.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (cust.favoriteDish && cust.favoriteDish.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesTier && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'orders') return (b.totalOrders || 0) - (a.totalOrders || 0);
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return (b.totalSpend || 0) - (a.totalSpend || 0);
    });

  const totalLTV = customers.reduce((sum, c) => sum + (c.totalSpend || 0), 0);
  const avgLTV = customers.length > 0 ? totalLTV / customers.length : 0;
  const vipCount = customers.filter(
    (c) => c.tier.toLowerCase().includes('vip') || c.tier.toLowerCase().includes('diamond')
  ).length;

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Customer name is required';
    if (!formData.phone.trim()) errors.phone = 'Phone number is required';
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    addCustomer(formData);
    setIsAddModalOpen(false);
    setFormData({
      name: '',
      phone: '',
      email: '',
      tier: 'Silver',
      dietaryPreference: 'Standard',
      favoriteDish: '',
      notes: '',
    });
    setFormErrors({});
  };

  const customerOrders = selectedCustomer
    ? customerService.getCustomerOrders(selectedCustomer, orders)
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Customer Relationship Management (CRM)
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            Track guest spending, last orders, dietary preferences, and full dining history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-brand-textSecondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, email, phone..."
              className="pl-9 pr-4 py-2 bg-white border border-lavender-200 rounded-2xl text-xs sm:text-sm text-brand-textPrimary placeholder-brand-textSecondary/70 focus:outline-none focus:ring-2 focus:ring-magenta-500/30 w-52 sm:w-64 shadow-sm"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort customers"
            className="px-3 py-2 bg-white border border-lavender-200 rounded-2xl text-xs font-semibold text-brand-textPrimary focus:outline-none shadow-sm"
          >
            <option value="spend">Highest Spending</option>
            <option value="orders">Most Orders</option>
            <option value="name">Name (A–Z)</option>
          </select>

          <Button variant="primary" size="md" leftIcon={Plus} onClick={() => setIsAddModalOpen(true)}>
            Add Customer
          </Button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Registered Diners</span>
          <p className="text-2xl font-black text-burgundy-950 mt-1.5">
            <AnimatedCounter value={customers.length} />
          </p>
          <span className="text-[11px] text-emerald-700 font-medium">Active CRM profiles</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">VIP & Diamond Tier</span>
          <p className="text-2xl font-black text-magenta-700 mt-1.5">
            <AnimatedCounter value={vipCount} />
          </p>
          <span className="text-[11px] text-brand-textSecondary">High-retention patrons</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Avg Customer LTV</span>
          <p className="text-2xl font-black text-burgundy-950 mt-1.5">
            <AnimatedCounter value={avgLTV} prefix="$" decimals={2} />
          </p>
          <span className="text-[11px] text-brand-textSecondary">Lifetime spending average</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
        {['all', 'vip', 'gold', 'silver', 'new'].map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setTierFilter(tier)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize shrink-0 transition-all ${
              tierFilter === tier
                ? 'bg-burgundy-800 text-white shadow-sm'
                : 'bg-white text-brand-textSecondary hover:bg-lavender-100 border border-lavender-200'
            }`}
          >
            {tier === 'all' ? 'All Diners' : `${tier} Tier`}
          </button>
        ))}
      </div>

      {/* Customers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredCustomers.map((cust) => {
          const isVip =
            cust.tier.toLowerCase().includes('vip') || cust.tier.toLowerCase().includes('diamond');
          const matchedOrders = customerService.getCustomerOrders(cust, orders);
          const latestOrder = matchedOrders[0];
          const lastOrderLabel = latestOrder
            ? `${latestOrder.id} (${formatCurrency(latestOrder.total)})`
            : cust.lastOrderId && cust.lastOrderId !== '—'
            ? `${cust.lastOrderId} (${formatCurrency(cust.lastOrderAmount || 0)})`
            : cust.lastVisit;

          return (
            <motion.div
              key={cust.id}
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -3 }}
              className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm hover:shadow-elevated transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white font-extrabold flex items-center justify-center text-sm shadow-sm">
                      {cust.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .substring(0, 2)}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm sm:text-base text-brand-textPrimary leading-tight">
                        {cust.name}
                      </h3>
                      <span
                        className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                          isVip
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-lavender-100 text-burgundy-900'
                        }`}
                      >
                        <Award className="w-3 h-3 text-amber-600" />
                        <span>{cust.tier}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 space-y-1 text-xs text-brand-textSecondary">
                  <p className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-burgundy-700 shrink-0" />
                    <span>{cust.phone}</span>
                  </p>
                  <p className="flex items-center space-x-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-magenta-600 shrink-0" />
                    <span className="truncate">{cust.email || 'No email listed'}</span>
                  </p>
                </div>

                <div className="mt-4 p-3 bg-lavender-50/70 rounded-2xl border border-lavender-100 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-brand-textSecondary">
                    <span className="flex items-center space-x-1">
                      <ShoppingBag className="w-3 h-3 text-burgundy-800" />
                      <span>Last Order:</span>
                    </span>
                    <strong className="text-burgundy-950 font-bold">{lastOrderLabel}</strong>
                  </div>
                  <div className="flex items-center justify-between text-brand-textSecondary">
                    <span className="flex items-center space-x-1">
                      <Heart className="w-3 h-3 text-magenta-600" />
                      <span>Favorite:</span>
                    </span>
                    <strong className="text-brand-textPrimary font-semibold truncate max-w-[145px]">
                      {cust.favoriteDish}
                    </strong>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="p-2.5 bg-lavender-50 rounded-2xl">
                    <span className="text-[10px] text-brand-textSecondary block uppercase font-medium">
                      Total Spending
                    </span>
                    <strong className="text-burgundy-950 font-extrabold text-sm">
                      {formatCurrency(cust.totalSpend)}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-lavender-50 rounded-2xl">
                    <span className="text-[10px] text-brand-textSecondary block uppercase font-medium">
                      Total Orders
                    </span>
                    <strong className="text-magenta-700 font-extrabold text-sm">
                      {cust.totalOrders} orders
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-lavender-100 flex items-center justify-between">
                <span className="text-[11px] text-brand-textSecondary flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>
                    Last visit: <strong className="text-brand-textPrimary">{cust.lastVisit}</strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerId(cust.id)}
                  className="flex items-center space-x-1 text-xs font-bold text-burgundy-800 hover:text-magenta-600 transition-colors"
                >
                  <span>Customer History</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Customer History & Profile Editor Modal */}
      <Modal
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomerId(null)}
        title={selectedCustomer ? selectedCustomer.name : ''}
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.tier} • ${selectedCustomer.totalOrders} Orders • Total Spending ${formatCurrency(
                selectedCustomer.totalSpend
              )}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {selectedCustomer && (
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="p-4 bg-lavender-50 rounded-2xl border border-lavender-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-brand-textSecondary block">Contact Info</span>
                <p className="font-bold text-brand-textPrimary mt-0.5">{selectedCustomer.phone}</p>
                <p className="text-brand-textSecondary">{selectedCustomer.email}</p>
              </div>
              <div>
                <label className="text-brand-textSecondary block mb-1">Loyalty Tier</label>
                <select
                  value={selectedCustomer.tier}
                  onChange={(e) => updateCustomer({ ...selectedCustomer, tier: e.target.value })}
                  className="w-full px-3 py-1.5 bg-white border border-lavender-200 rounded-xl font-bold text-burgundy-950 focus:outline-none"
                >
                  <option value="New Guest">New Guest</option>
                  <option value="Silver">Silver</option>
                  <option value="Gold VIP">Gold VIP</option>
                  <option value="Platinum VIP">Platinum VIP</option>
                  <option value="Diamond Black">Diamond Black</option>
                </select>
              </div>
            </div>

            {selectedCustomer.notes && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl text-xs text-amber-900">
                <strong>Hospitality Notes:</strong> {selectedCustomer.notes}
              </div>
            )}

            <div className="space-y-2.5">
              <h4 className="font-bold text-xs uppercase tracking-wider text-brand-textSecondary flex items-center space-x-1.5">
                <Receipt className="w-3.5 h-3.5 text-burgundy-800" />
                <span>Order History ({customerOrders.length} matched)</span>
              </h4>

              {customerOrders.length === 0 ? (
                <p className="text-xs text-brand-textSecondary py-6 text-center bg-lavender-50 rounded-2xl">
                  Historical orders archived; recent live orders appear here automatically.
                </p>
              ) : (
                customerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 bg-lavender-50 rounded-2xl border border-lavender-200 space-y-1.5 text-xs"
                  >
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-burgundy-950">
                        {ord.id} • {ord.type === 'dine-in' ? `Table ${ord.tableNumber}` : 'Takeaway'}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="text-emerald-700 font-black">{formatCurrency(ord.total)}</span>
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(ord)}
                          title="View Receipt"
                          className="p-1 rounded-lg bg-white border border-lavender-200 hover:bg-lavender-100 text-burgundy-900"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-brand-textSecondary">
                      {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </p>
                    <div className="flex justify-between text-[10px] text-brand-textSecondary/80 pt-1 border-t border-lavender-200/60">
                      <span>
                        {new Date(ord.createdAt).toLocaleDateString()} ({formatTimeAgo(ord.createdAt)})
                      </span>
                      <span className="capitalize font-semibold text-magenta-700">
                        {ord.orderStatus} • {ord.paymentMethod.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add Customer Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Customer Profile"
        subtitle="Register a VIP patron or regular guest into CRM"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-3.5">
          <Input
            label="Full Name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Sophia Laurent"
            error={formErrors.name}
          />
          <Input
            label="Phone Number"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+1 (555) 290-3388"
            error={formErrors.phone}
          />
          <Input
            label="Email Address"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="sophia@domain.com"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-brand-textPrimary mb-1">Tier</label>
              <select
                value={formData.tier}
                onChange={(e) => setFormData({ ...formData, tier: e.target.value })}
                className="w-full px-3 py-2 bg-lavender-50 border border-lavender-200 rounded-xl text-xs focus:outline-none"
              >
                <option value="New Guest">New Guest</option>
                <option value="Silver">Silver</option>
                <option value="Gold VIP">Gold VIP</option>
                <option value="Platinum VIP">Platinum VIP</option>
              </select>
            </div>
            <Input
              label="Favorite Dish"
              value={formData.favoriteDish}
              onChange={(e) => setFormData({ ...formData, favoriteDish: e.target.value })}
              placeholder="e.g. Wagyu Ribeye"
            />
          </div>

          <Input
            label="Hospitality Notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Allergies, preferred table, wine notes..."
          />

          <div className="flex justify-end space-x-2 pt-3 border-t border-lavender-100">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Customer
            </Button>
          </div>
        </form>
      </Modal>

      {receiptOrder && <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />}
    </div>
  );
};
