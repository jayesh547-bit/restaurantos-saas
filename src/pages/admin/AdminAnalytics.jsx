import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Download,
  Calendar,
  Award,
  Layers,
  ShoppingBag,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useRestaurant } from '../../context/RestaurantContext';
import { analyticsService } from '../../services/analyticsService';
import { formatCurrency, exportToCSV } from '../../lib/utils';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';

const DATE_RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '12m', label: '12M' },
];

const CustomTooltipStyle = {
  backgroundColor: 'rgba(255, 255, 255, 0.97)',
  borderRadius: '16px',
  border: '1px solid #ECE5F9',
  boxShadow: '0 10px 25px -5px rgba(114, 15, 42, 0.12)',
  fontSize: '12px',
};

export const AdminAnalytics = () => {
  const { orders, menuItems, totalRevenue, addNotification } = useRestaurant();
  const [timeRange, setTimeRange] = useState('7d');

  const analytics = useMemo(
    () =>
      analyticsService.getAnalyticsByRange({
        range: timeRange,
        orders,
        menuItems,
        totalRevenue,
      }),
    [timeRange, orders, menuItems, totalRevenue]
  );

  const handleExportAnalytics = () => {
    exportToCSV(analytics.revenueSeries, `restaurantos_analytics_${timeRange}.csv`);
    addNotification('Analytics Exported', `CSV downloaded for ${analytics.rangeLabel}.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Sales & Operational Analytics
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5 flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-magenta-600" />
            <span>
              Showing intelligence for: <strong className="text-burgundy-900">{analytics.rangeLabel}</strong>
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-white p-1 rounded-2xl border border-lavender-200 flex text-xs font-bold shadow-sm">
            {DATE_RANGES.map((range) => (
              <button
                key={range.id}
                type="button"
                onClick={() => setTimeRange(range.id)}
                className={`px-3.5 py-1.5 rounded-xl transition-all ${
                  timeRange === range.id
                    ? 'bg-burgundy-800 text-white shadow-sm'
                    : 'text-brand-textSecondary hover:text-burgundy-900'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportAnalytics}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-2xl bg-white border border-lavender-200 text-burgundy-950 text-xs font-bold hover:bg-lavender-50 transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          key={`rev-${timeRange}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm"
        >
          <div className="flex justify-between items-center text-xs font-semibold text-brand-textSecondary">
            <span>Gross Revenue ({timeRange.toUpperCase()})</span>
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
              +{analytics.metrics.revenueGrowth}%
            </span>
          </div>
          <p className="text-2xl font-black text-burgundy-950 mt-2">
            <AnimatedCounter value={analytics.metrics.revenue} prefix="$" decimals={2} />
          </p>
          <p className="text-[11px] text-brand-textSecondary mt-1">Pacing ahead of projected forecast</p>
        </motion.div>

        <motion.div
          key={`ord-${timeRange}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm"
        >
          <div className="flex justify-between items-center text-xs font-semibold text-brand-textSecondary">
            <span>Total Orders Volume</span>
            <span className="text-magenta-700 bg-magenta-50 px-2 py-0.5 rounded-full font-bold">Active</span>
          </div>
          <p className="text-2xl font-black text-brand-textPrimary mt-2">
            <AnimatedCounter value={analytics.metrics.orders} decimals={0} />
          </p>
          <p className="text-[11px] text-brand-textSecondary mt-1">Dine-in & takeaway tickets combined</p>
        </motion.div>

        <motion.div
          key={`aov-${timeRange}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm"
        >
          <div className="flex justify-between items-center text-xs font-semibold text-brand-textSecondary">
            <span>Average Order Value</span>
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
              +{analytics.metrics.aovDelta}%
            </span>
          </div>
          <p className="text-2xl font-black text-burgundy-950 mt-2">
            <AnimatedCounter value={analytics.metrics.aov} prefix="$" decimals={2} />
          </p>
          <p className="text-[11px] text-brand-textSecondary mt-1">Driven by beverage & dessert upsells</p>
        </motion.div>

        <motion.div
          key={`turn-${timeRange}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm"
        >
          <div className="flex justify-between items-center text-xs font-semibold text-brand-textSecondary">
            <span>Table Turnover Velocity</span>
            <span className="text-burgundy-700 bg-burgundy-50 px-2 py-0.5 rounded-full font-bold">Optimal</span>
          </div>
          <p className="text-2xl font-black text-magenta-700 mt-2">
            <AnimatedCounter value={analytics.metrics.turnoverMinutes} suffix=" mins" decimals={0} />
          </p>
          <p className="text-[11px] text-brand-textSecondary mt-1">Avg dwell time from seat to settle</p>
        </motion.div>
      </div>

      {/* 1. Revenue Overview (AreaChart: Gross Revenue vs Net Margin) */}
      <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 gap-2 border-b border-lavender-100">
          <div>
            <h3 className="font-bold text-base text-brand-textPrimary">1. Revenue Overview & Net Margin</h3>
            <p className="text-xs text-brand-textSecondary mt-0.5">
              Gross culinary revenue compared with estimated net margin ({analytics.rangeLabel})
            </p>
          </div>
          <div className="flex items-center space-x-3 text-xs font-semibold">
            <span className="flex items-center space-x-1.5 text-burgundy-900">
              <span className="w-3 h-3 rounded-full bg-burgundy-800" />
              <span>Gross Revenue</span>
            </span>
            <span className="flex items-center space-x-1.5 text-magenta-700">
              <span className="w-3 h-3 rounded-full bg-magenta-500" />
              <span>Net Margin</span>
            </span>
          </div>
        </div>

        <div className="h-72 mt-4 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analytics.revenueSeries} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="grossGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#720F2A" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#720F2A" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="marginGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#DB2777" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#DB2777" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0FC" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(val, name) => [formatCurrency(val), name]} contentStyle={CustomTooltipStyle} />
              <Area type="monotone" dataKey="revenue" name="Gross Revenue" stroke="#720F2A" strokeWidth={2.5} fill="url(#grossGrad)" />
              <Area type="monotone" dataKey="netMargin" name="Net Margin" stroke="#DB2777" strokeWidth={2} fill="url(#marginGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Weekly Sales & 3. Monthly Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm">
          <div className="pb-4 border-b border-lavender-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-brand-textPrimary">2. Weekly Sales vs Target</h3>
              <p className="text-xs text-brand-textSecondary mt-0.5">Daily gross revenue vs benchmark goal</p>
            </div>
            <TrendingUp className="w-4 h-4 text-burgundy-800" />
          </div>

          <div className="h-64 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weeklySales} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0FC" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Amount']} contentStyle={CustomTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="revenue" name="Actual Sales" fill="#720F2A" radius={[8, 8, 0, 0]} />
                <Bar dataKey="target" name="Budget Target" fill="#DDD2F5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm">
          <div className="pb-4 border-b border-lavender-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-brand-textPrimary">3. Monthly Sales Progression</h3>
              <p className="text-xs text-brand-textSecondary mt-0.5">Annual fiscal trajectory Jan–Dec</p>
            </div>
            <Calendar className="w-4 h-4 text-magenta-600" />
          </div>

          <div className="h-64 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthlySales} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0FC" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Monthly Revenue']} contentStyle={CustomTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="revenue" name="Actual Monthly" fill="#DB2777" radius={[6, 6, 0, 0]} />
                <Bar dataKey="target" name="Target" fill="#EDE9FE" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. Order Trends & 5. Sales by Category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm">
          <div className="pb-4 border-b border-lavender-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-brand-textPrimary">4. Order Trends (Dine-In vs Takeaway)</h3>
              <p className="text-xs text-brand-textSecondary mt-0.5">Channel breakdown across {analytics.rangeLabel}</p>
            </div>
            <ShoppingBag className="w-4 h-4 text-burgundy-800" />
          </div>

          <div className="h-64 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.revenueSeries} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0FC" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CustomTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="dineIn" name="Dine-In Orders" stroke="#720F2A" strokeWidth={3} dot={{ r: 4, fill: '#720F2A' }} />
                <Line type="monotone" dataKey="takeaway" name="Takeaway Orders" stroke="#DB2777" strokeWidth={2.5} dot={{ r: 3.5, fill: '#DB2777' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm flex flex-col justify-between">
          <div className="pb-4 border-b border-lavender-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-brand-textPrimary">5. Sales by Category</h3>
              <p className="text-xs text-brand-textSecondary mt-0.5">Revenue percentage distribution</p>
            </div>
            <Layers className="w-4 h-4 text-magenta-600" />
          </div>

          <div className="h-56 my-2 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.categoryBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                  dataKey="value"
                  label={({ name, value }) => `${name.split(' ')[0]} ${value}%`}
                >
                  {analytics.categoryBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, _name, item) => [`${value}% (${formatCurrency(item.payload.revenue)})`, item.payload.name]}
                  contentStyle={CustomTooltipStyle}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-lavender-100 text-[11px]">
            {analytics.categoryBreakdown.map((cat) => (
              <div key={cat.name} className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                <span className="truncate text-brand-textSecondary">{cat.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. Best-Selling Products Bar Chart & Ranking */}
      <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm">
        <div className="pb-4 border-b border-lavender-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-brand-textPrimary">6. Best-Selling Products</h3>
            <p className="text-xs text-brand-textSecondary mt-0.5">Top performing dishes ranked by gross revenue & units ordered</p>
          </div>
          <Award className="w-5 h-5 text-amber-500" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-4 items-center">
          <div className="lg:col-span-3 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.bestSellingProducts}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F4F0FC" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B5E7B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="shortName" width={140} tick={{ fontSize: 11, fill: '#1E1428', fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Dish Revenue']} contentStyle={CustomTooltipStyle} />
                <Bar dataKey="revenue" name="Gross Sales ($)" fill="#720F2A" radius={[0, 8, 8, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            {analytics.bestSellingProducts.map((prod, index) => (
              <div
                key={prod.id}
                className="p-3 rounded-2xl bg-lavender-50/70 border border-lavender-200/80 flex items-center justify-between gap-3"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <span className="font-black text-xs text-burgundy-800 w-4">#{index + 1}</span>
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-10 h-10 rounded-xl object-cover border border-lavender-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-brand-textPrimary truncate">{prod.name}</p>
                    <p className="text-[11px] text-brand-textSecondary">
                      {prod.units} units • ⭐ {prod.rating}
                    </p>
                  </div>
                </div>
                <span className="font-black text-xs sm:text-sm text-burgundy-950 shrink-0">
                  {formatCurrency(prod.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
