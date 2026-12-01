import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Menu as MenuIcon,
  X,
  LogOut,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  ChefHat,
  Smartphone,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { DASHBOARD_NAV_ITEMS } from '../constants/navigation';
import { ROUTES } from '../constants/routes';
import { useAuth } from '../context/AuthContext';
import { useRestaurant } from '../context/RestaurantContext';
import { AICopilotModal } from '../components/ai/AICopilotModal';
import { ToastContainer } from '../components/common/ToastContainer';

export const DashboardLayout = () => {
  const {
    user,
    normalizedRole,
    isCloudAuth,
    memberships,
    switchRestaurant,
    logout,
    switchRole,
  } = useAuth();
  const {
    activeOrders,
    settings,
    isHydratingData,
    dataError,
    retryCloudSync,
  } = useRestaurant();
  const navigate = useNavigate();
  const location = useLocation();
  const profileRef = useRef(null);

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('restaurantos_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isAiCopilotOpen, setIsAiCopilotOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  // Listen for custom open-ai-copilot events fired from nested dashboard views
  useEffect(() => {
    const handleOpenCopilot = () => setIsAiCopilotOpen(true);
    window.addEventListener('open-ai-copilot', handleOpenCopilot);
    return () => window.removeEventListener('open-ai-copilot', handleOpenCopilot);
  }, []);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleCollapseSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('restaurantos_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  const currentNav = DASHBOARD_NAV_ITEMS.find((item) => item.path === location.pathname);

  useEffect(() => {
    const sectionTitle = currentNav?.label || 'Dashboard';
    document.title = `${sectionTitle} — RestaurantOS`;
  }, [currentNav?.label]);

  const visibleNavItems = DASHBOARD_NAV_ITEMS.filter((item) => {
    if (normalizedRole === 'kitchen_staff') {
      return ['overview', 'orders', 'kitchen'].includes(item.id);
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-lavender-50 flex flex-col font-sans selection:bg-magenta-100 selection:text-burgundy-900">
      {/* Top Global Header Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-lavender-200/80 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-xl text-burgundy-950 hover:bg-lavender-100 lg:hidden transition-colors"
          >
            {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={toggleCollapseSidebar}
            aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex p-2 rounded-xl text-brand-textSecondary hover:text-burgundy-950 hover:bg-lavender-100 transition-colors"
          >
            {isSidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          <NavLink to={ROUTES.DASHBOARD} className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-burgundy-900 via-burgundy-800 to-magenta-600 flex items-center justify-center text-white shadow-soft">
              <Sparkles className="w-4 h-4 text-magenta-200 animate-pulse" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-burgundy-950 via-burgundy-800 to-magenta-700 bg-clip-text text-transparent block leading-none">
                RestaurantOS
              </span>
              {currentNav && (
                <span className="text-[10px] font-semibold text-brand-textSecondary hidden sm:block mt-0.5">
                  Admin / {currentNav.label}
                </span>
              )}
            </div>
          </NavLink>
        </div>

        {/* Quick Portal Switchers */}
        <div className="hidden md:flex items-center space-x-2">
          <NavLink
            to={ROUTES.getOrderUrl()}
            target="_blank"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-brand-textSecondary hover:text-burgundy-900 hover:bg-lavender-100 transition-colors border border-transparent hover:border-lavender-200"
          >
            <Smartphone className="w-3.5 h-3.5 text-magenta-600" />
            <span>Mobile Menu</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </NavLink>

          <NavLink
            to={ROUTES.KITCHEN}
            target="_blank"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-brand-textSecondary hover:text-burgundy-900 hover:bg-lavender-100 transition-colors border border-transparent hover:border-lavender-200"
          >
            <ChefHat className="w-3.5 h-3.5 text-amber-600" />
            <span>Kitchen Display</span>
            {activeOrders.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-burgundy-800 text-white text-[9px] font-bold flex items-center justify-center">
                {activeOrders.length}
              </span>
            )}
            <ExternalLink className="w-3 h-3 opacity-60" />
          </NavLink>
        </div>

        {/* Right Tools & User Profile */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setIsAiCopilotOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-burgundy-800 to-magenta-600 text-white text-xs font-bold shadow-sm hover:shadow-glow transition-all active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 text-magenta-200" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
              className="flex items-center space-x-2 p-1.5 rounded-2xl bg-lavender-100/80 hover:bg-lavender-200/80 border border-lavender-200 transition-all text-xs"
            >
              <div className="w-7 h-7 rounded-xl bg-burgundy-800 text-white font-bold flex items-center justify-center text-xs">
                {user?.avatar || 'OS'}
              </div>
              <span className="font-bold text-brand-textPrimary hidden sm:inline max-w-[120px] truncate">
                {user?.name || 'Administrator'}
              </span>
            </button>

            <AnimatePresence>
              {isProfileDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-elevated border border-lavender-200 p-3 z-50 text-left space-y-2"
                >
                  <div className="px-2 py-1.5 border-b border-lavender-100">
                    <p className="text-xs font-bold text-brand-textPrimary">{user?.name}</p>
                    <p className="text-[10px] text-brand-textSecondary">{user?.email}</p>
                    <span className="inline-block mt-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-magenta-50 text-magenta-700 border border-magenta-200">
                      Role: {user?.role || 'owner'}
                    </span>
                  </div>

                  {/* Role Switcher (Demo Only) vs Tenant Venue Selector (Cloud RLS Mode) */}
                  {!isCloudAuth ? (
                    <>
                      <div className="px-2 py-1 text-[11px] font-bold text-brand-textSecondary uppercase tracking-wider">
                        Switch Active Role:
                      </div>
                      <div className="grid grid-cols-3 gap-1 px-1">
                        {['owner', 'manager', 'kitchen'].map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              switchRole(r);
                              setIsProfileDropdownOpen(false);
                            }}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                              user?.role === r
                                ? 'bg-burgundy-800 text-white'
                                : 'bg-lavender-50 text-brand-textSecondary hover:bg-lavender-100'
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : memberships.length > 1 ? (
                    <div className="space-y-1 px-1">
                      <span className="px-1 text-[10px] font-bold text-brand-textSecondary uppercase tracking-wider block">
                        Switch Restaurant Tenant:
                      </span>
                      {memberships.map((m) => (
                        <button
                          key={m.restaurantId}
                          type="button"
                          onClick={() => {
                            switchRestaurant(m.restaurantId);
                            setIsProfileDropdownOpen(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                            user?.restaurantId === m.restaurantId
                              ? 'bg-burgundy-800 text-white'
                              : 'bg-lavender-50 text-brand-textPrimary hover:bg-lavender-100'
                          }`}
                        >
                          {m.name} ({m.role})
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className="pt-2 border-t border-lavender-100">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Layout Area */}
      <div className="flex-1 flex min-w-0">
        {/* Mobile Backdrop */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-burgundy-950/40 backdrop-blur-sm lg:hidden"
          />
        )}

        {/* Collapsible Desktop + Mobile Sidebar */}
        <aside
          className={`fixed top-14 bottom-0 left-0 z-30 bg-white/95 backdrop-blur-xl border-r border-lavender-200/80 flex flex-col justify-between transition-all duration-300 ease-in-out ${
            isSidebarCollapsed ? 'lg:w-20 w-64' : 'w-64'
          } ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        >
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-none">
            <div
              className={`px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-brand-textSecondary/70 flex items-center justify-between ${
                isSidebarCollapsed ? 'lg:hidden' : ''
              }`}
            >
              <span>Navigation & Control</span>
            </div>

            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              const badgeCount =
                item.badgeKey === 'activeOrders' || item.badgeKey === 'kitchenOrders'
                  ? activeOrders.length
                  : 0;

              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end={item.path === ROUTES.DASHBOARD}
                  title={isSidebarCollapsed ? item.label : undefined}
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className={`relative w-full flex items-center ${
                    isSidebarCollapsed ? 'lg:justify-center lg:px-2 px-3.5' : 'justify-between px-3.5'
                  } py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all duration-200 group ${
                    isActive
                      ? 'text-white'
                      : item.highlight
                      ? 'text-magenta-700 hover:bg-magenta-50/80'
                      : 'text-brand-textSecondary hover:text-burgundy-950 hover:bg-lavender-100/70'
                  }`}
                >
                  {/* Animated Active Pill Background */}
                  {isActive && (
                    <motion.div
                      layoutId="sidebarActivePill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className={`absolute inset-0 rounded-2xl -z-0 ${
                        item.highlight
                          ? 'bg-gradient-to-r from-burgundy-900 to-magenta-700 shadow-soft'
                          : 'bg-burgundy-800 shadow-sm'
                      }`}
                    />
                  )}

                  <div className="relative z-10 flex items-center space-x-3">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                        isActive
                          ? 'text-white'
                          : item.highlight
                          ? 'text-magenta-600'
                          : 'text-burgundy-800/80'
                      }`}
                    />
                    <span className={isSidebarCollapsed ? 'lg:hidden' : ''}>{item.label}</span>
                  </div>

                  {/* Badges & Chevrons: Always visible on mobile drawer; hidden on lg when collapsed */}
                  <div
                    className={`relative z-10 flex items-center space-x-1.5 ${
                      isSidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {badgeCount > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isActive
                            ? 'bg-white text-burgundy-900'
                            : 'bg-magenta-100 text-magenta-700'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                    <ChevronRight
                      className={`w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity ${
                        isActive ? 'opacity-100 text-white' : 'text-brand-textSecondary'
                      }`}
                    />
                  </div>

                  {/* Small dot indicator for badges when collapsed on desktop */}
                  {isSidebarCollapsed && badgeCount > 0 && (
                    <span className="hidden lg:block absolute top-1.5 right-2 w-2 h-2 rounded-full bg-magenta-500 z-10" />
                  )}
                </NavLink>
              );
            })}
          </div>

          {/* Collapse Button Footer & Venue Card */}
          <div className="p-3 border-t border-lavender-200/80 bg-lavender-50/60 space-y-2">
            <button
              type="button"
              onClick={toggleCollapseSidebar}
              className="hidden lg:flex w-full items-center justify-center space-x-2 py-2 rounded-xl bg-white hover:bg-lavender-100 border border-lavender-200 text-xs font-bold text-brand-textSecondary hover:text-burgundy-950 transition-colors"
            >
              {isSidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <>
                  <ChevronLeft className="w-4 h-4" />
                  <span>Collapse Sidebar</span>
                </>
              )}
            </button>

            <div
              className={`p-2.5 rounded-2xl bg-white border border-lavender-200 shadow-sm flex items-center ${
                isSidebarCollapsed ? 'lg:justify-center' : 'space-x-3'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                RO
              </div>
              <div className={`flex-1 min-w-0 ${isSidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-bold text-brand-textPrimary truncate">
                  {settings?.restaurantName || user?.restaurantName || 'RestaurantOS'}
                </p>
                <p className="text-[10px] text-emerald-700 font-semibold truncate flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Terminal Online</span>
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area with Smooth Page Transitions */}
        <main
          className={`flex-1 transition-all duration-300 p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto w-full min-w-0 ${
            isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'
          }`}
        >
          {!isCloudAuth && normalizedRole === 'kitchen_staff' && (
            <div className="mb-4 px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Demo Kitchen Role Active:</strong> Management tabs (Payments, Menu, Staff, Settings) are hidden for kitchen staff.
              </span>
              <button
                type="button"
                onClick={() => switchRole('owner')}
                className="px-3 py-1 rounded-xl bg-burgundy-800 hover:bg-burgundy-900 text-white font-bold transition-colors"
              >
                Switch to Owner
              </button>
            </div>
          )}

          {isHydratingData && (
            <div className="mb-4 px-4 py-2.5 rounded-2xl bg-white border border-lavender-200 text-xs font-bold text-burgundy-900 flex items-center space-x-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-magenta-600 animate-ping" />
              <span>Syncing restaurant workspace from Supabase...</span>
            </div>
          )}

          {dataError && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex flex-wrap items-center justify-between gap-2">
              <span>{dataError}</span>
              <button
                type="button"
                onClick={retryCloudSync}
                className="px-3 py-1 rounded-xl bg-rose-700 text-white font-bold hover:bg-rose-800"
              >
                Retry Sync
              </button>
            </div>
          )}

          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Floating Notifications */}
      <ToastContainer />

      {/* Global AI Copilot Modal */}
      <AICopilotModal
        isOpen={isAiCopilotOpen}
        onClose={() => setIsAiCopilotOpen(false)}
      />
    </div>
  );
};
