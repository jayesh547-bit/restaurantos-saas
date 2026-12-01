import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ChefHat,
  Volume2,
  VolumeX,
  Bell,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Sparkles,
  Search,
  History,
  LayoutGrid,
  Plus,
  Radio,
  ArrowLeft,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { playKitchenChime, formatTime } from '../../lib/utils';
import { ROUTES } from '../../constants/routes';
import { KitchenTicketCard, computeTicketTimers } from './KitchenTicketCard';

const KDS_COLUMNS = [
  {
    key: 'pending',
    title: 'New Orders',
    subtitle: 'Awaiting kitchen acceptance',
    accentBorder: 'border-amber-500/50',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    dotColor: 'bg-amber-400',
    emptyText: 'No pending tickets.',
  },
  {
    key: 'accepted',
    title: 'Accepted Orders',
    subtitle: 'Queued for prep station',
    accentBorder: 'border-sky-500/50',
    badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    dotColor: 'bg-sky-400',
    emptyText: 'Queue clear.',
  },
  {
    key: 'preparing',
    title: 'Preparing Orders',
    subtitle: 'Cooking on active line',
    accentBorder: 'border-rose-500/50',
    badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    dotColor: 'bg-rose-400',
    emptyText: 'Nothing on range.',
  },
  {
    key: 'ready',
    title: 'Ready Orders',
    subtitle: 'Plated for runner pickup',
    accentBorder: 'border-emerald-500/50',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    dotColor: 'bg-emerald-400',
    emptyText: 'Pass clear.',
  },
];

export const KitchenDisplay = () => {
  const {
    orders,
    updateOrderStatus,
    updateOrderPriority,
    createDemoKitchenOrder,
    orderSyncInfo,
    settings,
    setSettings,
  } = useRestaurant();

  const shouldReduceMotion = useReducedMotion();
  const [now, setNow] = useState(Date.now());
  const [checkedItems, setCheckedItems] = useState({});
  const [viewMode, setViewMode] = useState('board'); // 'board' | 'history'
  const [quickFilter, setQuickFilter] = useState('all'); // 'all' | 'priority' | 'delayed' | 'dine-in' | 'takeaway'
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [newOrderBanner, setNewOrderBanner] = useState(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  useEffect(() => {
    document.title = 'Kitchen Display System (KDS) — RestaurantOS';
  }, []);

  const knownOrderIdsRef = useRef(new Set(orders.map((o) => o.id)));

  // Live 1-second timer tick for smooth order waiting & preparation countdowns
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync browser fullscreenchange state
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Detect newly arriving orders for visual banner & accessible announcement
  useEffect(() => {
    const known = knownOrderIdsRef.current;
    const incoming = orders.filter(
      (o) => !known.has(o.id) && (o.orderStatus === 'pending' || o.orderStatus === 'accepted')
    );

    if (incoming.length > 0) {
      const latest = incoming[0];
      setNewOrderBanner({
        orderId: latest.id,
        customerName: latest.customerName,
        tableLabel: latest.type === 'dine-in' ? `Table #${latest.tableNumber || '03'}` : 'Takeaway',
        itemCount: (latest.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0),
        priority: latest.priority,
      });
      setLiveAnnouncement(
        `New kitchen ticket ${latest.id} for ${latest.customerName}, ${
          latest.type === 'dine-in' ? `Table ${latest.tableNumber}` : 'Takeaway'
        }`
      );
    }

    orders.forEach((o) => known.add(o.id));
  }, [orders]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } catch {
      // Fallback visual fullscreen toggle when restricted in headless/sandbox environments
      setIsFullscreen((prev) => !prev);
    }
  };

  const toggleSoundAlerts = () => {
    const nextEnabled = !settings.enableAudioAlerts;
    setSettings((prev) => ({ ...prev, enableAudioAlerts: nextEnabled }));
    if (nextEnabled) {
      playKitchenChime('new_order');
    }
  };

  const toggleItemCheck = (orderId, idx) => {
    const key = `${orderId}-${idx}`;
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const cyclePriority = (orderId, nextPriority) => {
    updateOrderPriority(orderId, nextPriority);
  };

  // Apply search & quick filters before splitting into the 4 columns
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const timers = computeTicketTimers(order, now);
      if (quickFilter === 'priority' && order.priority === 'normal') return false;
      if (quickFilter === 'delayed' && !timers.isDelayed) return false;
      if (quickFilter === 'dine-in' && order.type !== 'dine-in') return false;
      if (quickFilter === 'takeaway' && order.type !== 'takeaway') return false;

      if (!q) return true;
      const inItems = (order.items || []).some((i) => i.name.toLowerCase().includes(q));
      return (
        order.id.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        (order.tableNumber || '').toLowerCase().includes(q) ||
        inItems
      );
    });
  }, [orders, quickFilter, searchQuery, now]);

  const columnsData = useMemo(() => {
    const grouped = {
      pending: [],
      accepted: [],
      preparing: [],
      ready: [],
    };
    const priorityRank = { vip: 0, rush: 1, normal: 2 };

    filteredOrders.forEach((order) => {
      if (grouped[order.orderStatus]) {
        grouped[order.orderStatus].push(order);
      }
    });

    Object.keys(grouped).forEach((statusKey) => {
      grouped[statusKey].sort((a, b) => {
        const pDiff = (priorityRank[a.priority] ?? 2) - (priorityRank[b.priority] ?? 2);
        if (pDiff !== 0) return pDiff;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
    });

    return grouped;
  }, [filteredOrders]);

  const completedAndCancelledOrders = useMemo(
    () =>
      filteredOrders
        .filter((o) => o.orderStatus === 'completed' || o.orderStatus === 'cancelled')
        .sort(
          (a, b) =>
            new Date(b.completedAt || b.cancelledAt || b.createdAt).getTime() -
            new Date(a.completedAt || a.cancelledAt || a.createdAt).getTime()
        ),
    [filteredOrders]
  );

  const delayedCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.orderStatus !== 'completed' &&
          o.orderStatus !== 'cancelled' &&
          computeTicketTimers(o, now).isDelayed
      ).length,
    [orders, now]
  );

  return (
    <div
      className={`min-h-screen bg-slate-950 text-slate-100 flex flex-col space-y-4 ${
        isFullscreen ? 'p-4 sm:p-6 fixed inset-0 z-50 overflow-y-auto' : 'p-4 sm:p-6 lg:p-8'
      }`}
    >
      {/* Screen-reader live region (per WCAG & Modern Web Guidance) */}
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Top KDS Control Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-start sm:items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-600 flex items-center justify-center text-white shadow-lg shrink-0">
            <ChefHat className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white">
                KITCHEN DISPLAY SYSTEM (KDS)
              </h1>
              <span
                title={orderSyncInfo?.transport}
                className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold border border-emerald-500/40"
              >
                <Radio className="w-3 h-3 animate-pulse" />
                <span>{orderSyncInfo?.label || 'Demo Sync · Local Browser Tabs'}</span>
              </span>
              {delayedCount > 0 && (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-black animate-pulse">
                  <AlertTriangle className="w-3 h-3" />
                  <span>{delayedCount} Delayed</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              4-Stage Kitchen Workflow • Shared local demo store across Customer, KDS & Admin
            </p>
          </div>
        </div>

        {/* Touch-Friendly Header Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={ROUTES.DASHBOARD_KITCHEN}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700 inline-flex items-center space-x-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Admin</span>
          </Link>

          <button
            type="button"
            onClick={createDemoKitchenOrder}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center space-x-1.5 transition-colors shadow-sm"
            title="Create a simulated incoming ticket for demo testing"
          >
            <Plus className="w-4 h-4" />
            <span>New Demo Order</span>
          </button>

          <button
            type="button"
            onClick={toggleSoundAlerts}
            aria-pressed={settings.enableAudioAlerts}
            className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center space-x-1.5 transition-colors ${
              settings.enableAudioAlerts
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {settings.enableAudioAlerts ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>{settings.enableAudioAlerts ? 'Sound On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => playKitchenChime('new_order')}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-700 inline-flex items-center space-x-1.5 transition-colors"
            title="Test Kitchen Audio Bell"
          >
            <Bell className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Test Bell</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-pressed={isFullscreen}
            className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center space-x-1.5 transition-colors ${
              isFullscreen
                ? 'bg-indigo-600 border-indigo-400 text-white'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </header>

      {/* Incoming New Order Alert Banner */}
      {newOrderBanner && (
        <div
          role="status"
          className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-amber-500/20 border border-amber-400/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-lg"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="text-xs sm:text-sm">
              <span className="font-black text-amber-300 uppercase tracking-wide mr-2">
                New Order Notification:
              </span>
              <span className="font-bold text-white">
                #{newOrderBanner.orderId} • {newOrderBanner.customerName} ({newOrderBanner.tableLabel},{' '}
                {newOrderBanner.itemCount} items)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNewOrderBanner(null)}
            className="self-end sm:self-auto px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-amber-200 text-xs font-bold border border-amber-500/40"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* View Switcher & Touch Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition-all ${
              viewMode === 'board'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Active KDS Board</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('history')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition-all ${
              viewMode === 'history'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Completed & History ({completedAndCancelledOrders.length})</span>
          </button>

          <div className="h-6 w-px bg-slate-800 hidden sm:block mx-1" />

          {[
            { id: 'all', label: 'All' },
            { id: 'priority', label: 'VIP / Rush' },
            { id: 'delayed', label: `Delayed (${delayedCount})` },
            { id: 'dine-in', label: 'Dine-In' },
            { id: 'takeaway', label: 'Takeaway' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setQuickFilter(pill.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                quickFilter === pill.id
                  ? 'bg-slate-200 text-slate-950'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Ticket Search */}
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search #ORD, table, guest or dish..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          />
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'history' ? (
        <section aria-label="Completed and Rejected Orders" className="space-y-4">
          {completedAndCancelledOrders.length === 0 ? (
            <div className="py-16 text-center bg-slate-900/70 rounded-3xl border border-slate-800 space-y-2">
              <CheckCircle2 className="w-12 h-12 text-slate-500 mx-auto" />
              <p className="font-bold text-base text-white">No Completed or Rejected Orders Yet</p>
              <p className="text-xs text-slate-400">
                Completed tickets from Ready Orders will appear here with completion times.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {completedAndCancelledOrders.map((order) => (
                <KitchenTicketCard
                  key={order.id}
                  order={order}
                  now={now}
                  checkedItems={checkedItems}
                  onToggleItemCheck={toggleItemCheck}
                  onTransition={updateOrderStatus}
                  onCyclePriority={cyclePriority}
                  reducedMotion={Boolean(shouldReduceMotion)}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        /* Dedicated 4-Column Kitchen Display System (Desktop 4-Col, Tablet 2-Col) */
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 flex-1 items-start">
            {KDS_COLUMNS.map((col) => {
              const colOrders = columnsData[col.key] || [];
              return (
                <section
                  key={col.key}
                  aria-label={`${col.title} column`}
                  className={`bg-slate-900/60 rounded-3xl border ${col.accentBorder} p-3.5 flex flex-col space-y-3 min-h-[360px]`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${col.dotColor}`} />
                        <h2 className="font-black text-sm sm:text-base text-white tracking-tight">
                          {col.title}
                        </h2>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{col.subtitle}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-black border ${col.badgeBg}`}
                    >
                      {colOrders.length}
                    </span>
                  </div>

                  {/* Column Ticket Stack */}
                  {colOrders.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-slate-500 text-xs space-y-1.5">
                      <Sparkles className="w-5 h-5 text-slate-600" />
                      <span>{col.emptyText}</span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {colOrders.map((order) => (
                        <KitchenTicketCard
                          key={order.id}
                          order={order}
                          now={now}
                          checkedItems={checkedItems}
                          onToggleItemCheck={toggleItemCheck}
                          onTransition={updateOrderStatus}
                          onCyclePriority={cyclePriority}
                          reducedMotion={Boolean(shouldReduceMotion)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Recently Completed Bar with Completed Order Times */}
          {completedAndCancelledOrders.length > 0 && (
            <section
              aria-label="Recent Completed Order Times"
              className="bg-slate-900/70 rounded-2xl border border-slate-800 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-300">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <span>Recently Completed Order Times</span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewMode('history')}
                  className="text-[11px] font-bold text-emerald-400 hover:underline"
                >
                  View All ({completedAndCancelledOrders.length})
                </button>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {completedAndCancelledOrders.slice(0, 6).map((ord) => {
                  const t = computeTicketTimers(ord, now);
                  const isCanceled = ord.orderStatus === 'cancelled';
                  return (
                    <div
                      key={`recent-${ord.id}`}
                      className={`shrink-0 px-3 py-2 rounded-xl border text-xs flex items-center space-x-2.5 ${
                        isCanceled
                          ? 'bg-rose-950/30 border-rose-800/50 text-rose-200'
                          : 'bg-slate-800/80 border-slate-700 text-slate-200'
                      }`}
                    >
                      <span className="font-black text-white">{ord.id}</span>
                      <span className="text-slate-400">
                        {ord.type === 'dine-in' ? `T-${ord.tableNumber || '03'}` : 'Takeaway'}
                      </span>
                      <span className={isCanceled ? 'text-rose-300 font-bold' : 'text-emerald-300 font-bold'}>
                        {isCanceled
                          ? `Rejected ${formatTime(ord.cancelledAt || ord.createdAt)}`
                          : `Done ${formatTime(ord.completedAt || ord.createdAt)} (${t.totalElapsedMins}m)`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
