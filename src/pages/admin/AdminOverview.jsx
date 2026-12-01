import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign,
  ShoppingBag,
  Flame,
  Users,
  TrendingUp,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  Eye,
  CreditCard,
  Award,
  Activity,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency, formatTimeAgo, formatTime } from '../../lib/utils';
import { ReceiptModal } from '../../components/common/ReceiptModal';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';

export const AdminOverview = ({ onNavigateToOrders, onOpenAiCopilot }) => {
  const {
    orders,
    activeOrders,
    customers,
    menuItems,
    totalRevenue,
    averageOrderValue,
    revenueGrowth,
    analyticsData,
    transactions,
    tables,
  } = useRestaurant();

  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState(null);
  const [salesChartPeriod, setSalesChartPeriod] = useState('weekly'); // 'hourly' | 'weekly' | 'monthly'

  // Best-selling food items
  const bestsellers = [...menuItems]
    .sort((a, b) => (b.unitsSold || b.reviewCount) - (a.unitsSold || a.reviewCount))
    .slice(0, 5);

  const occupiedTables = tables.filter((t) => t.status === 'occupied').length;
  const occupancyRate = tables.length > 0 ? Math.round((occupiedTables / tables.length) * 100) : 0;

  const kpis = [
    {
      title: 'Total Revenue',
      numericValue: totalRevenue,
      prefix: '$',
      decimals: 2,
      trend: '+18.4%',
      isPositive: true,
      subtitle: 'settled gross today',
      icon: DollarSign,
      gradient: 'from-burgundy-900 to-burgundy-800',
    },
    {
      title: 'Total Orders',
      numericValue: orders.length,
      prefix: '',
      decimals: 0,
      trend: '+12.6%',
      isPositive: true,
      subtitle: 'completed & in-flight',
      icon: ShoppingBag,
      gradient: 'from-burgundy-800 to-magenta-700',
    },
    {
      title: 'Active Orders',
      numericValue: activeOrders.length,
      prefix: '',
      decimals: 0,
      trend: 'Live Queue',
      isPositive: true,
      subtitle: 'in prep / ready',
      icon: Flame,
      gradient: 'from-magenta-700 to-rose-600',
      pulse: activeOrders.length > 0,
    },
    {
      title: 'Total Customers',
      numericValue: customers.length,
      prefix: '',
      decimals: 0,
      trend: '+15.2%',
      isPositive: true,
      subtitle: 'registered diner CRM',
      icon: Users,
      gradient: 'from-purple-900 to-indigo-800',
    },
    {
      title: 'Average Order Value',
      numericValue: averageOrderValue,
      prefix: '$',
      decimals: 2,
      trend: '+5.1%',
      isPositive: true,
      subtitle: 'spend per ticket',
      icon: TrendingUp,
      gradient: 'from-burgundy-950 to-purple-900',
    },
    {
      title: 'Revenue Growth',
      numericValue: typeof revenueGrowth === 'number' ? revenueGrowth : 18.4,
      prefix: '+',
      suffix: '%',
      decimals: 1,
      trend: 'MoM Surge',
      isPositive: true,
      subtitle: 'vs prior 30-day period',
      icon: ArrowUpRight,
      gradient: 'from-emerald-700 to-teal-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Executive Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-burgundy-950 via-burgundy-900 to-magenta-900 p-6 sm:p-8 text-white shadow-elevated"
      >
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-magenta-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs text-magenta-200 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-magenta-300" />
              <span>RestaurantOS Operations Radar Active</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Executive Restaurant Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Real-time synchronization across guest digital ordering, kitchen prep queues, floor table seating ({occupancyRate}% occupied), and revenue analytics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenAiCopilot}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-white text-burgundy-950 text-xs sm:text-sm font-bold shadow-lg hover:bg-magenta-50 transition-all hover:scale-[1.02] active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-magenta-600" />
              <span>Ask AI Copilot</span>
            </button>
            <button
              type="button"
              onClick={onNavigateToOrders}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold border border-white/20 transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-white" />
              <span>Manage Orders ({activeOrders.length})</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* 6 KPI Metric Cards with Animated Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -3 }}
              transition={{ delay: idx * 0.05, duration: 0.25 }}
              className="bg-white rounded-3xl p-5 border border-lavender-200/90 shadow-sm hover:shadow-elevated hover:border-magenta-200 transition-all relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-textSecondary">{kpi.title}</span>
                <div
                  className={`w-9 h-9 rounded-2xl bg-gradient-to-tr ${kpi.gradient} flex items-center justify-center text-white shadow-sm shrink-0`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-1">
                <span className="text-xl sm:text-2xl font-black text-brand-textPrimary tracking-tight">
                  <AnimatedCounter
                    value={kpi.numericValue}
                    prefix={kpi.prefix}
                    suffix={kpi.suffix || ''}
                    decimals={kpi.decimals}
                  />
                </span>
                <span
                  className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    kpi.isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {kpi.trend}
                </span>
              </div>

              <p className="mt-1.5 text-[11px] text-brand-textSecondary/80">{kpi.subtitle}</p>

              {kpi.pulse && (
                <div className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-magenta-500 animate-ping" />
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Velocity / Weekly / Monthly Switchable Chart (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-lavender-200/90 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 gap-3 border-b border-lavender-100">
            <div>
              <h3 className="font-bold text-base text-brand-textPrimary">
                {salesChartPeriod === 'hourly'
                  ? 'Hourly Sales Velocity & Traffic'
                  : salesChartPeriod === 'weekly'
                  ? 'Weekly Sales vs Revenue Target'
                  : 'Monthly Revenue Trajectory'}
              </h3>
              <p className="text-xs text-brand-textSecondary mt-0.5">
                {salesChartPeriod === 'hourly'
                  ? 'Peak dining rush occurs between 6:00 PM - 9:00 PM'
                  : salesChartPeriod === 'weekly'
                  ? 'Weekend dinner seating pushes Friday–Sunday performance above budget'
                  : 'Full-year revenue curve demonstrating steady compound growth'}
              </p>
            </div>

            <div className="flex items-center bg-lavender-100/80 p-1 rounded-2xl border border-lavender-200 text-xs font-bold self-start sm:self-center">
              {[
                { id: 'hourly', label: 'Today' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSalesChartPeriod(tab.id)}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    salesChartPeriod === tab.id
                      ? 'bg-burgundy-800 text-white shadow-sm'
                      : 'text-brand-textSecondary hover:text-burgundy-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {salesChartPeriod === 'hourly' ? (
                <AreaChart data={analyticsData.hourlySales} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#720F2A" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#720F2A" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="ordersGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DB2777" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#DB2777" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0FC" />
                  <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.96)',
                      borderRadius: '16px',
                      border: '1px solid #ECE5F9',
                      boxShadow: '0 10px 25px -5px rgba(114, 15, 42, 0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#720F2A" strokeWidth={2.5} fill="url(#revenueGrad)" />
                  <Area type="monotone" dataKey="orders" name="Orders" stroke="#DB2777" strokeWidth={2} fill="url(#ordersGrad)" />
                </AreaChart>
              ) : salesChartPeriod === 'weekly' ? (
                <BarChart data={analyticsData.weeklySales} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0FC" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), 'Amount']}
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.96)',
                      borderRadius: '16px',
                      border: '1px solid #ECE5F9',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenue" name="Actual Sales" fill="#720F2A" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="target" name="Target" fill="#DDD2F5" radius={[8, 8, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={analyticsData.monthlySales} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="monthlyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DB2777" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#DB2777" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0FC" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), 'Revenue']}
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.96)',
                      borderRadius: '16px',
                      border: '1px solid #ECE5F9',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" name="Monthly Revenue" stroke="#720F2A" strokeWidth={2.5} fill="url(#monthlyGrad)" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Share Donut Chart (1 Col) */}
        <div className="bg-white rounded-3xl p-6 border border-lavender-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-brand-textPrimary">Category Revenue Share</h3>
            <p className="text-xs text-brand-textSecondary mt-0.5">Wood-fired pizzas & gourmet cuts lead margin</p>
          </div>

          <div className="h-56 relative flex items-center justify-center my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analyticsData.categoryBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {analyticsData.categoryBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value}% Share`, 'Revenue']}
                  contentStyle={{
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    border: '1px solid #ECE5F9',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute text-center pointer-events-none">
              <span className="text-xs text-brand-textSecondary">Top Cat</span>
              <p className="font-bold text-sm text-burgundy-950">Pizzas 34%</p>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            {analyticsData.categoryBreakdown.map((cat, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-brand-textSecondary">{cat.name}</span>
                </div>
                <span className="font-bold text-brand-textPrimary">{cat.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Live Incoming Orders + Best-Selling Food Items */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Live Orders (2 Cols) */}
        <div className="lg:col-span-2 min-w-0 bg-white rounded-3xl p-4 sm:p-6 border border-lavender-200/90 shadow-sm">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-lavender-100">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-base text-brand-textPrimary">Recent Live Orders</h3>
                {activeOrders.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-magenta-50 text-magenta-700 text-xs font-bold border border-magenta-200">
                    {activeOrders.length} In-Flight
                  </span>
                )}
              </div>
              <p className="text-xs text-brand-textSecondary mt-0.5">
                Synchronized across dining tables, kitchen tickets, and POS
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateToOrders}
              className="shrink-0 text-xs font-bold text-burgundy-800 hover:text-magenta-600 flex items-center space-x-1"
            >
              <span>View All</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-lavender-100 mt-2">
            {orders.slice(0, 5).map((order) => {
              const statusColors = {
                pending: 'bg-amber-50 text-amber-700 border-amber-200',
                accepted: 'bg-blue-50 text-blue-700 border-blue-200',
                preparing: 'bg-purple-50 text-purple-700 border-purple-200',
                ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                completed: 'bg-gray-100 text-gray-700 border-gray-200',
                cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
              };

              return (
                <div
                  key={order.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-lavender-50/50 rounded-2xl px-2 transition-colors"
                >
                  <div className="flex items-center space-x-3 min-w-0 max-w-full flex-1">
                    <div className="w-10 h-10 shrink-0 rounded-2xl bg-lavender-100 border border-lavender-200 flex items-center justify-center text-burgundy-900 font-bold text-xs">
                      {order.type === 'dine-in' ? `T-${order.tableNumber || '0'}` : 'TA'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-2 min-w-0">
                        <span className="font-bold text-xs sm:text-sm text-brand-textPrimary shrink-0">{order.id}</span>
                        <span className="text-xs text-brand-textSecondary truncate">• {order.customerName}</span>
                      </div>
                      <p className="text-xs text-brand-textSecondary mt-0.5 truncate sm:max-w-md">
                        {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <p className="font-bold text-sm text-burgundy-950">{formatCurrency(order.total)}</p>
                      <p className="text-[10px] text-brand-textSecondary">{formatTimeAgo(order.createdAt)}</p>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                        statusColors[order.orderStatus] || 'bg-gray-100'
                      }`}
                    >
                      {order.orderStatus}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedReceiptOrder(order)}
                      title="View & Print Bill"
                      className="p-1.5 rounded-xl text-brand-textSecondary hover:text-burgundy-900 hover:bg-lavender-200 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Popular Food Items (1 Col) */}
        <div className="bg-white rounded-3xl p-6 border border-lavender-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-lavender-100">
              <h3 className="font-bold text-base text-brand-textPrimary">Best-Selling Items</h3>
              <span className="text-xs font-semibold text-magenta-600">Top Movers</span>
            </div>

            <div className="space-y-3.5 mt-4">
              {bestsellers.map((item, idx) => (
                <div key={item.id} className="flex items-center space-x-3">
                  <span className="w-5 text-center font-bold text-xs text-burgundy-900">#{idx + 1}</span>
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-11 h-11 rounded-xl object-cover border border-lavender-200"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-brand-textPrimary truncate">{item.name}</p>
                    <div className="flex items-center space-x-2 text-[11px] text-brand-textSecondary mt-0.5">
                      <span>{formatCurrency(item.price)}</span>
                      <span>•</span>
                      <span className="text-amber-600 font-semibold">⭐ {item.rating}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-burgundy-900 bg-lavender-100 px-2 py-0.5 rounded-full">
                      {item.unitsSold || item.reviewCount} sold
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 p-3.5 bg-lavender-50 rounded-2xl border border-lavender-200 text-xs flex items-center justify-between">
            <span className="text-brand-textSecondary font-medium">Kitchen Prep Velocity</span>
            <span className="font-bold text-burgundy-900">~14.5 min avg</span>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Restaurant Performance Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-lavender-200/90 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-lavender-100">
            <div className="flex items-center space-x-2">
              <CreditCard className="w-4 h-4 text-burgundy-800" />
              <h3 className="font-bold text-base text-brand-textPrimary">Recent Transactions</h3>
            </div>
            <span className="text-xs text-brand-textSecondary font-medium">Latest settlements</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            {transactions.slice(0, 4).map((txn) => (
              <div
                key={txn.id}
                className="p-3.5 rounded-2xl bg-lavender-50/70 border border-lavender-200/80 flex items-center justify-between text-xs"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-burgundy-950 truncate">
                    {txn.id} • {txn.customer}
                  </p>
                  <p className="text-[11px] text-brand-textSecondary truncate mt-0.5">
                    {txn.method} • {formatTime(txn.timestamp)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-black text-brand-textPrimary">{formatCurrency(txn.amount)}</p>
                  <span
                    className={`text-[10px] font-bold uppercase ${
                      txn.status === 'refunded' ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {txn.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Restaurant Performance Card */}
        <div className="bg-white rounded-3xl p-6 border border-lavender-200/90 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-lavender-100">
            <Activity className="w-4 h-4 text-magenta-600" />
            <h3 className="font-bold text-base text-brand-textPrimary">Restaurant Performance</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-brand-textSecondary">Floor Table Occupancy</span>
                <span className="text-burgundy-950 font-bold">{occupancyRate}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-lavender-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-burgundy-800 to-magenta-600"
                  style={{ width: `${occupancyRate}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-brand-textSecondary">Guest Satisfaction Index</span>
                <span className="text-emerald-700 font-bold">97.2%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-lavender-100 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: '97.2%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-brand-textSecondary">On-Time Kitchen SLA</span>
                <span className="text-magenta-700 font-bold">94.8%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-lavender-100 overflow-hidden">
                <div className="h-full rounded-full bg-magenta-500" style={{ width: '94.8%' }} />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-lavender-100 flex items-center justify-between text-[11px] text-brand-textSecondary">
            <span className="flex items-center space-x-1">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>Peak Operational Score</span>
            </span>
            <strong className="text-burgundy-900 font-extrabold">A+ Tier</strong>
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}
    </div>
  );
};
