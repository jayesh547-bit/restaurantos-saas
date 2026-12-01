import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  MapPin,
  Clock,
  Plus,
  Star,
  ChevronRight,
  ChevronDown,
  Leaf,
  Info,
  Phone,
  Wifi,
  Check,
  UtensilsCrossed,
  ShoppingBag,
  Ban,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency } from '../../lib/utils';
import { INITIAL_CATEGORIES } from '../../data/mockData';
import { ROUTES } from '../../constants/routes';
import { restaurantService } from '../../services/restaurantService';
import { CustomerItemDetailModal } from './CustomerItemDetailModal';
import { CustomerCartDrawer } from './CustomerCartDrawer';
import { CustomerCheckoutModal } from './CustomerCheckoutModal';
import { CustomerOrderConfirmation } from './CustomerOrderConfirmation';

const DietaryIndicator = ({ dietary }) => {
  const isVeg = dietary === 'veg' || dietary === 'vegan';
  return (
    <span
      className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-sm ${
        dietary === 'veg'
          ? 'bg-emerald-600/95 text-white'
          : dietary === 'vegan'
          ? 'bg-teal-600/95 text-white'
          : 'bg-rose-700/95 text-white'
      }`}
    >
      <span className="w-2.5 h-2.5 rounded-[3px] border border-white/90 bg-white flex items-center justify-center">
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isVeg ? 'bg-emerald-600' : 'bg-rose-700'
          }`}
        />
      </span>
      <span>{dietary.toUpperCase()}</span>
    </span>
  );
};

export const CustomerOrderingApp = ({ restaurantSlug = 'aura-dining', initialTableNumber }) => {
  const {
    storefrontRestaurant,
    menuItems,
    categories,
    cart,
    cartSubtotal,
    addToCart,
    activeTableNumber,
    setActiveTableNumber,
    diningMode,
    setDiningMode,
    settings,
    activeCustomerOrderId,
  } = useRestaurant();

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState('all'); // 'all' | 'veg' | 'non-veg'
  const [selectedItemForModal, setSelectedItemForModal] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [viewMode, setViewMode] = useState('menu'); // 'menu' | 'confirmation'
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState(null);

  useEffect(() => {
    setViewMode('menu');
    setConfirmedOrder(null);
  }, [restaurantSlug]);

  useEffect(() => {
    if (initialTableNumber) {
      setActiveTableNumber(initialTableNumber);
      setDiningMode('dine-in');
    }
  }, [initialTableNumber, setActiveTableNumber, setDiningMode]);

  const restaurant = useMemo(
    () =>
      storefrontRestaurant && storefrontRestaurant.slug === restaurantSlug
        ? storefrontRestaurant
        : restaurantService.getBySlug(restaurantSlug),
    [storefrontRestaurant, restaurantSlug]
  );

  const displayName = restaurant.name;
  const displayTagline = restaurant.tagline || settings.tagline;
  const displayLogo = restaurant.logoUrl || settings.logoUrl;

  useEffect(() => {
    document.title = `${displayName} — Digital Menu | RestaurantOS`;
  }, [displayName]);

  const cartItemsCount = cart.reduce((acc, i) => acc + i.quantity, 0);

  const featuredItems = useMemo(
    () => menuItems.filter((item) => item.isFeatured || item.isBestseller),
    [menuItems]
  );

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDietary =
        dietaryFilter === 'all' ||
        (dietaryFilter === 'veg' && (item.dietary === 'veg' || item.dietary === 'vegan')) ||
        (dietaryFilter === 'non-veg' && item.dietary === 'non-veg');

      return matchesCategory && matchesSearch && matchesDietary;
    });
  }, [menuItems, selectedCategory, searchTerm, dietaryFilter]);

  const handleQuickAdd = (item) => {
    if (!item.isAvailable) return;
    addToCart(item, 1);
    setRecentlyAddedId(item.id);
    setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === item.id ? null : prev));
    }, 1100);
  };

  return (
    <div className="min-h-screen bg-lavender-50 text-brand-textPrimary pb-28">
      {/* View Switcher: Menu vs Post-Checkout Order Confirmation */}
      {viewMode === 'confirmation' && confirmedOrder ? (
        <CustomerOrderConfirmation
          order={confirmedOrder}
          onBackToMenu={() => setViewMode('menu')}
        />
      ) : (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 space-y-5">
          {/* Top Restaurant Hero Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-burgundy-950 via-burgundy-900 to-magenta-900 text-white p-5 sm:p-8 shadow-elevated"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-magenta-500/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start space-x-3.5 sm:space-x-4">
                  {/* Restaurant Logo / Monogram */}
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0 shadow-lg overflow-hidden">
                    {displayLogo ? (
                      <img
                        src={displayLogo}
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-black text-lg sm:text-xl tracking-tight text-white">
                        {restaurant.monogram}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-extrabold text-xl sm:text-3xl tracking-tight leading-tight">
                        {displayName}
                      </h1>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 text-[10px] font-bold border border-emerald-400/30 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>{restaurant.isOpenNow ? 'Open Now' : 'Closed'}</span>
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-white/85 mt-1 font-medium">
                      {displayTagline}
                    </p>
                    <p className="text-[11px] sm:text-xs text-white/70 mt-1 max-w-2xl leading-relaxed">
                      {restaurant.description}
                    </p>
                  </div>
                </div>

                {/* Track Live Order via Dedicated React Router Page */}
                {activeCustomerOrderId && (
                  <Link
                    to={ROUTES.getTrackUrl(activeCustomerOrderId)}
                    className="self-start flex items-center space-x-2 px-4 py-2 rounded-2xl bg-white text-burgundy-950 font-bold text-xs shadow-md hover:bg-magenta-50 transition-all shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-magenta-600 animate-pulse" />
                    <span>Track Order #{activeCustomerOrderId}</span>
                  </Link>
                )}
              </div>

              {/* Meta Pills & Info Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Dine-In / Takeaway Quick Mode Switcher */}
                  <div className="inline-flex items-center p-0.5 rounded-full bg-black/25 border border-white/15">
                    <button
                      type="button"
                      onClick={() => setDiningMode('dine-in')}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                        diningMode === 'dine-in'
                          ? 'bg-white text-burgundy-950 shadow-sm'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      <UtensilsCrossed className="w-3 h-3" />
                      <span>Table #{activeTableNumber}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiningMode('takeaway')}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                        diningMode === 'takeaway'
                          ? 'bg-white text-burgundy-950 shadow-sm'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      <ShoppingBag className="w-3 h-3" />
                      <span>Takeaway</span>
                    </button>
                  </div>

                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-white/90">
                    <Clock className="w-3.5 h-3.5 text-magenta-300" />
                    <span>{restaurant.todayHours}</span>
                  </div>

                  <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-white/90">
                    <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                    <span className="font-bold">{restaurant.rating}</span>
                    <span className="text-white/70">({restaurant.reviewCount})</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowInfoPanel((prev) => !prev)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-bold transition-colors"
                >
                  <Info className="w-3.5 h-3.5 text-magenta-200" />
                  <span>Hours & Info</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showInfoPanel ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Expandable Restaurant Hours & Details Drawer */}
              <AnimatePresence>
                {showInfoPanel && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-magenta-200 block">
                          Opening Hours
                        </span>
                        {restaurant.openingHours.map((slot) => (
                          <div key={slot.day} className="flex justify-between text-white/85 gap-2">
                            <span>{slot.day}</span>
                            <span className="font-semibold">{slot.hours}</span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-magenta-200 block">
                          Location & Contact
                        </span>
                        <p className="flex items-start space-x-1.5 text-white/85">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-magenta-300" />
                          <span>{restaurant.address}</span>
                        </p>
                        <p className="flex items-center space-x-1.5 text-white/85">
                          <Phone className="w-3.5 h-3.5 shrink-0 text-magenta-300" />
                          <span>{restaurant.phone}</span>
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-magenta-200 block">
                          Venue Perks
                        </span>
                        <p className="flex items-center space-x-1.5 text-white/85">
                          <Wifi className="w-3.5 h-3.5 shrink-0 text-magenta-300" />
                          <span>Guest Wi-Fi: {restaurant.wifiName}</span>
                        </p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {restaurant.features.map((feat) => (
                            <span
                              key={feat}
                              className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-medium text-white/90"
                            >
                              {feat}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Featured Food Items Horizontal Showcase */}
          {featuredItems.length > 0 && !searchTerm && selectedCategory === 'all' && dietaryFilter === 'all' && (
            <section aria-label="Featured Food Items" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-magenta-600" />
                  <h2 className="font-extrabold text-sm sm:text-base text-burgundy-950">
                    Featured Signature Dishes
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-brand-textSecondary">
                  Chef recommended
                </span>
              </div>

              <div className="flex items-stretch space-x-3 overflow-x-auto pb-2 scrollbar-none">
                {featuredItems.map((item) => {
                  const isAvailable = item.isAvailable !== false;
                  return (
                    <motion.div
                      key={`featured-${item.id}`}
                      whileHover={isAvailable ? { y: -2 } : undefined}
                      onClick={() => isAvailable && setSelectedItemForModal(item)}
                      className={`w-60 sm:w-64 shrink-0 bg-white rounded-2xl border border-lavender-200 shadow-sm overflow-hidden flex flex-col justify-between transition-all ${
                        isAvailable ? 'cursor-pointer hover:shadow-md' : 'opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div>
                        <div className="relative h-28 bg-lavender-100 overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.name}
                            className={`w-full h-full object-cover ${!isAvailable ? 'grayscale' : ''}`}
                          />
                          <div className="absolute top-2 left-2 flex items-center space-x-1">
                            <DietaryIndicator dietary={item.dietary} />
                          </div>
                          {!isAvailable && (
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <span className="px-2.5 py-1 rounded-full bg-rose-900/90 text-white text-[10px] font-bold uppercase tracking-wider">
                                Sold Out
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="p-3">
                          <h3 className="font-bold text-xs sm:text-sm text-brand-textPrimary truncate">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-brand-textSecondary line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="px-3 pb-3 flex items-center justify-between">
                        <span className="font-black text-sm text-burgundy-950">
                          {formatCurrency(item.price)}
                        </span>
                        <button
                          type="button"
                          disabled={!isAvailable}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickAdd(item);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center space-x-1 ${
                            !isAvailable
                              ? 'bg-lavender-100 text-brand-textSecondary cursor-not-allowed'
                              : recentlyAddedId === item.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-burgundy-800 hover:bg-burgundy-900 text-white'
                          }`}
                        >
                          {!isAvailable ? (
                            <span>Unavailable</span>
                          ) : recentlyAddedId === item.id ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              <span>Add</span>
                            </>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Search & Dietary Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-brand-textSecondary absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search pizzas, wagyu, mocktails, pasta..."
                className="w-full pl-10 pr-4 py-3 bg-white border border-lavender-200 rounded-2xl text-xs sm:text-sm text-brand-textPrimary placeholder-brand-textSecondary/70 focus:outline-none focus:ring-2 focus:ring-magenta-500/30 shadow-sm"
              />
            </div>

            {/* Dietary Tabs (All, Veg, Non-Veg) */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setDietaryFilter('all')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                    dietaryFilter === 'all'
                      ? 'bg-burgundy-800 text-white shadow-sm'
                      : 'bg-white text-brand-textSecondary border border-lavender-200 hover:bg-lavender-100'
                  }`}
                >
                  All Dishes
                </button>
                <button
                  type="button"
                  onClick={() => setDietaryFilter('veg')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center space-x-1 ${
                    dietaryFilter === 'veg'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'bg-white text-emerald-800 border border-emerald-200 hover:bg-emerald-50'
                  }`}
                >
                  <Leaf className="w-3 h-3 text-emerald-500" />
                  <span>Vegetarian Only</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDietaryFilter('non-veg')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                    dietaryFilter === 'non-veg'
                      ? 'bg-burgundy-800 text-white shadow-sm'
                      : 'bg-white text-brand-textSecondary border border-lavender-200 hover:bg-lavender-100'
                  }`}
                >
                  Non-Veg
                </button>
              </div>

              <span className="text-[11px] text-brand-textSecondary hidden sm:block">
                Showing {filteredItems.length} dishes
              </span>
            </div>
          </div>

          {/* Category Pills Slider */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {(categories?.length ? categories : INITIAL_CATEGORIES).map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-burgundy-900 to-magenta-700 text-white shadow-soft scale-105'
                      : 'bg-white text-brand-textSecondary hover:bg-lavender-100 border border-lavender-200'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Empty Search State */}
          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 border border-lavender-200 text-center space-y-2">
              <p className="font-bold text-base text-burgundy-950">No dishes match your filter</p>
              <p className="text-xs text-brand-textSecondary">
                Try clearing your search keyword or switching category filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('all');
                  setDietaryFilter('all');
                }}
                className="mt-2 px-4 py-2 rounded-xl bg-burgundy-800 text-white text-xs font-bold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            /* Food Cards Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredItems.map((item) => {
                const isAvailable = item.isAvailable !== false;

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`bg-white rounded-3xl overflow-hidden border border-lavender-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                      !isAvailable ? 'opacity-75' : ''
                    }`}
                  >
                    <div>
                      {/* Food Image with overlays */}
                      <div
                        onClick={() => isAvailable && setSelectedItemForModal(item)}
                        className={`relative h-44 sm:h-48 w-full bg-lavender-100 overflow-hidden group ${
                          isAvailable ? 'cursor-pointer' : 'cursor-not-allowed'
                        }`}
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className={`w-full h-full object-cover transition-transform duration-300 ${
                            isAvailable ? 'group-hover:scale-105' : 'grayscale'
                          }`}
                        />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          {item.isBestseller && (
                            <span className="px-2.5 py-0.5 rounded-full bg-magenta-600/90 backdrop-blur-md text-white text-[10px] font-bold shadow-sm">
                              ⭐ Chef Pick
                            </span>
                          )}
                          <DietaryIndicator dietary={item.dietary} />
                        </div>

                        {!isAvailable && (
                          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-900/95 text-white text-xs font-bold border border-white/20">
                              <Ban className="w-3.5 h-3.5" />
                              <span>Currently Unavailable</span>
                            </span>
                          </div>
                        )}

                        <div className="absolute bottom-2.5 right-3 bg-black/60 backdrop-blur-md text-white px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center space-x-1">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span>{item.rating}</span>
                          <span className="text-white/70">({item.reviewCount})</span>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            onClick={() => isAvailable && setSelectedItemForModal(item)}
                            className={`font-extrabold text-base text-brand-textPrimary leading-snug transition-colors ${
                              isAvailable ? 'cursor-pointer hover:text-magenta-700' : ''
                            }`}
                          >
                            {item.name}
                          </h3>
                          <span className="font-black text-base text-burgundy-950 shrink-0">
                            {formatCurrency(item.price)}
                          </span>
                        </div>

                        <p className="text-xs text-brand-textSecondary mt-1.5 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Add Button */}
                    <div className="px-4 sm:px-5 pb-4 pt-2 flex items-center justify-between border-t border-lavender-100">
                      <span className="text-[11px] text-brand-textSecondary">
                        {isAvailable ? `~${item.preparationTime} mins` : 'Sold out for today'}
                      </span>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => handleQuickAdd(item)}
                        className={`flex items-center space-x-1 px-4 py-2 rounded-2xl text-xs font-bold shadow-sm transition-all ${
                          !isAvailable
                            ? 'bg-lavender-100 text-brand-textSecondary cursor-not-allowed shadow-none'
                            : recentlyAddedId === item.id
                            ? 'bg-emerald-600 text-white scale-105'
                            : 'bg-burgundy-800 hover:bg-burgundy-900 text-white hover:scale-105 active:scale-95'
                        }`}
                      >
                        {!isAvailable ? (
                          <span>Unavailable</span>
                        ) : recentlyAddedId === item.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Floating Bottom Cart Bar (Mobile & Desktop) */}
      {cart.length > 0 && viewMode === 'menu' && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4 max-w-lg mx-auto">
          <motion.button
            type="button"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            onClick={() => setIsCartOpen(true)}
            className="w-full p-4 rounded-3xl bg-gradient-to-r from-burgundy-950 via-burgundy-800 to-magenta-700 text-white shadow-2xl flex items-center justify-between border border-white/20 active:scale-98 transition-all"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center font-black text-sm">
                {cartItemsCount}
              </div>
              <div className="text-left">
                <span className="text-xs text-white/80 block">
                  {diningMode === 'dine-in' ? `Table #${activeTableNumber} Order` : 'Takeaway Order'}
                </span>
                <span className="font-extrabold text-sm">{formatCurrency(cartSubtotal)}</span>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 font-bold text-xs sm:text-sm">
              <span>View Order Cart</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </motion.button>
        </div>
      )}

      {/* Item Detail / Customization Modal */}
      {selectedItemForModal && (
        <CustomerItemDetailModal
          item={selectedItemForModal}
          onClose={() => setSelectedItemForModal(null)}
          onAddToCart={addToCart}
        />
      )}

      {/* Cart Slide-Over Drawer */}
      <CustomerCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onProceedToCheckout={() => setIsCheckoutOpen(true)}
      />

      {/* Checkout Modal */}
      <CustomerCheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderPlacedSuccess={(newOrder) => {
          setConfirmedOrder(newOrder);
          setIsCheckoutOpen(false);
          setViewMode('confirmation');
        }}
      />
    </div>
  );
};
