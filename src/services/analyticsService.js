import { INITIAL_ANALYTICS } from '../data/mockData';
import { storageClient, STORAGE_KEYS } from './storageClient';

const RANGE_MULTIPLIERS = {
  today: { revenue: 0.22, orders: 0.2, growth: 14.2, aovDelta: 2.8, label: 'Today (Live Service)' },
  '7d': { revenue: 1, orders: 1, growth: 18.4, aovDelta: 5.1, label: 'Last 7 Days' },
  '30d': { revenue: 4.3, orders: 4.1, growth: 21.7, aovDelta: 6.4, label: 'Last 30 Days' },
  '12m': { revenue: 52.4, orders: 49.8, growth: 34.8, aovDelta: 9.2, label: 'Full Year (12 Months)' },
};

export const analyticsService = {
  getOverviewKPIs: ({ orders, customers, totalRevenue, averageOrderValue }) => {
    const activeOrders = orders.filter(
      (o) => o.orderStatus !== 'completed' && o.orderStatus !== 'cancelled'
    );
    return {
      totalRevenue,
      totalOrders: orders.length,
      activeOrdersCount: activeOrders.length,
      totalCustomers: customers.length,
      averageOrderValue,
      revenueGrowth: INITIAL_ANALYTICS.summary.revenueGrowth,
    };
  },

  getAnalyticsByRange: ({ range = '7d', orders = [], menuItems = [], totalRevenue = 0 }) => {
    const mult = RANGE_MULTIPLIERS[range] || RANGE_MULTIPLIERS['7d'];

    const baselineRevenue = range === 'today' ? totalRevenue + 2840 : INITIAL_ANALYTICS.summary.totalRevenue * mult.revenue;
    const baselineOrders = range === 'today' ? orders.length + 48 : Math.round(INITIAL_ANALYTICS.summary.totalOrders * mult.orders);
    const aov = baselineOrders > 0 ? baselineRevenue / baselineOrders : 52.28;

    const revenueSeries =
      range === 'today'
        ? INITIAL_ANALYTICS.hourlySales.map((h) => ({
            label: h.hour,
            revenue: h.revenue,
            netMargin: Math.round(h.revenue * 0.65),
            orders: h.orders,
            dineIn: h.dineIn,
            takeaway: h.takeaway,
          }))
        : range === '12m'
        ? INITIAL_ANALYTICS.monthlySales.map((m) => ({
            label: m.month,
            revenue: m.revenue,
            netMargin: Math.round(m.revenue * 0.66),
            orders: m.orders,
            dineIn: Math.round(m.orders * 0.72),
            takeaway: Math.round(m.orders * 0.28),
          }))
        : INITIAL_ANALYTICS.weeklySales.map((w) => ({
            label: w.day,
            revenue: Math.round(w.revenue * (range === '30d' ? 4.1 : 1)),
            netMargin: Math.round(w.netMargin * (range === '30d' ? 4.1 : 1)),
            orders: Math.round(w.orders * (range === '30d' ? 4.1 : 1)),
            dineIn: Math.round(w.dineIn * (range === '30d' ? 4.1 : 1)),
            takeaway: Math.round(w.takeaway * (range === '30d' ? 4.1 : 1)),
          }));

    const bestSellingProducts = [...menuItems]
      .map((item) => {
        const units = Math.round((item.unitsSold || item.reviewCount || 80) * (range === 'today' ? 0.12 : range === '30d' ? 1.8 : range === '12m' ? 8.4 : 1));
        return {
          id: item.id,
          name: item.name,
          shortName: item.name.length > 22 ? `${item.name.slice(0, 20)}…` : item.name,
          category: item.category,
          units,
          revenue: Math.round(units * item.price),
          rating: item.rating,
          image: item.image,
        };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    return {
      rangeLabel: mult.label,
      metrics: {
        revenue: baselineRevenue,
        revenueGrowth: mult.growth,
        orders: baselineOrders,
        aov,
        aovDelta: mult.aovDelta,
        turnoverMinutes: range === 'today' ? 45 : 48,
      },
      revenueSeries,
      weeklySales: INITIAL_ANALYTICS.weeklySales,
      monthlySales: INITIAL_ANALYTICS.monthlySales,
      hourlySales: INITIAL_ANALYTICS.hourlySales,
      categoryBreakdown: INITIAL_ANALYTICS.categoryBreakdown,
      bestSellingProducts,
    };
  },

  getSettings: () =>
    storageClient.read(STORAGE_KEYS.SETTINGS, {
      restaurantName: 'RestaurantOS • AURA Dining',
      tagline: 'Modern Gastronomy & AI Culinary Experience',
      currency: 'USD',
      currencySymbol: '$',
      taxRate: 5.0,
      serviceChargeRate: 5.0,
      enableAudioAlerts: true,
      autoAcceptOrders: false,
      googleSheetsConnected: false,
      googleSheetsSyncInterval: 'Manual',
      instagramConnected: true,
    }),

  saveSettings: (settings) => {
    storageClient.write(STORAGE_KEYS.SETTINGS, settings);
    return settings;
  },
};

