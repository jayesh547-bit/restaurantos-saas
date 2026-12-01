import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Minus, Check, Clock, Flame } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { restaurantService } from '../../services/restaurantService';

export const CustomerItemDetailModal = ({ item, onClose, onAddToCart }) => {
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [spiceLevel, setSpiceLevel] = useState('Standard');
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);

  if (!item) return null;

  const availableAddons = restaurantService.getCustomizationAddons();
  const chosenAddons = availableAddons.filter((a) => selectedAddonIds.includes(a.id));
  const addonsCost = chosenAddons.reduce((sum, a) => sum + a.price, 0);
  const unitTotal = item.price + addonsCost;

  const toggleAddon = (id) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAdd = () => {
    const finalNote =
      spiceLevel !== 'Standard'
        ? `Spice: ${spiceLevel}. ${specialInstructions}`.trim()
        : specialInstructions.trim();

    onAddToCart(item, quantity, finalNote, chosenAddons);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-burgundy-950/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0"
      />

      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="relative z-10 bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-lavender-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Hero Food Image */}
        <div className="relative h-56 sm:h-64 w-full bg-lavender-100 overflow-hidden shrink-0">
          <motion.img
            initial={{ scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.45 }}
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="absolute top-4 right-4 p-2 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-black/75 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3 left-4 flex flex-wrap gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-sm ${
                item.dietary === 'veg'
                  ? 'bg-emerald-600/90 text-white'
                  : item.dietary === 'vegan'
                  ? 'bg-teal-600/90 text-white'
                  : 'bg-amber-600/90 text-white'
              }`}
            >
              {item.dietary?.toUpperCase()}
            </span>
            {item.isFeatured && (
              <span className="px-2.5 py-0.5 rounded-full bg-magenta-600/90 text-white text-[10px] font-bold backdrop-blur-md">
                ⭐ Featured
              </span>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-xl text-burgundy-950 leading-tight">
                {item.name}
              </h3>
              <p className="text-xs text-brand-textSecondary mt-1.5 leading-relaxed">
                {item.description}
              </p>
            </div>
            <span className="font-black text-xl text-burgundy-900 shrink-0">
              {formatCurrency(item.price)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-brand-textSecondary pt-1">
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-lavender-50 border border-lavender-200">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              <span>{item.calories || 420} kcal</span>
            </span>
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-lavender-50 border border-lavender-200">
              <Clock className="w-3.5 h-3.5 text-burgundy-800" />
              <span>~{item.preparationTime} mins prep</span>
            </span>
            {item.allergens?.length > 0 && (
              <span className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                Allergens: {item.allergens.join(', ')}
              </span>
            )}
          </div>

          {/* Spice Preference */}
          <div className="space-y-2 pt-3 border-t border-lavender-100">
            <label className="block text-xs font-bold text-brand-textPrimary uppercase tracking-wider">
              Spice Preference
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['Mild', 'Standard', 'Extra Spice 🔥'].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSpiceLevel(level)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                    spiceLevel === level
                      ? 'bg-burgundy-800 text-white border-burgundy-800 shadow-sm'
                      : 'bg-lavender-50 text-brand-textSecondary border-lavender-200 hover:bg-lavender-100'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Customization Add-Ons */}
          <div className="space-y-2 pt-2 border-t border-lavender-100">
            <label className="block text-xs font-bold text-brand-textPrimary uppercase tracking-wider">
              Optional Culinary Add-Ons
            </label>
            <div className="space-y-2">
              {availableAddons.map((addon) => {
                const isSelected = selectedAddonIds.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => toggleAddon(addon.id)}
                    className={`w-full p-3 rounded-2xl border text-xs flex items-center justify-between transition-all ${
                      isSelected
                        ? 'border-magenta-500 bg-magenta-50/60 text-burgundy-950 font-bold shadow-sm'
                        : 'border-lavender-200 bg-lavender-50/50 text-brand-textPrimary hover:bg-lavender-100'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <span
                        className={`w-5 h-5 rounded-lg flex items-center justify-center border ${
                          isSelected
                            ? 'bg-magenta-600 border-magenta-600 text-white'
                            : 'bg-white border-lavender-300'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                      <span>{addon.name}</span>
                    </div>
                    <span className="font-bold text-burgundy-900">+{formatCurrency(addon.price)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Special Requests */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-brand-textPrimary uppercase tracking-wider">
              Special Instructions / Dietary Notes
            </label>
            <textarea
              rows="2"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="e.g. Sauce on side, dressing separate, extra napkins..."
              className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-magenta-500/30"
            />
          </div>
        </div>

        {/* Bottom Quantity & Add Button */}
        <div className="p-4 sm:p-5 bg-lavender-50 border-t border-lavender-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center space-x-3 bg-white p-1.5 rounded-2xl border border-lavender-200 shadow-inner">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              aria-label="Decrease quantity"
              className="w-8 h-8 rounded-xl bg-lavender-100 hover:bg-lavender-200 flex items-center justify-center text-burgundy-900 font-bold transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-6 text-center font-black text-sm text-brand-textPrimary">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(quantity + 1)}
              aria-label="Increase quantity"
              className="w-8 h-8 rounded-xl bg-burgundy-800 hover:bg-burgundy-900 flex items-center justify-center text-white font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!item.isAvailable}
            onClick={handleAdd}
            className="flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-burgundy-900 to-magenta-700 hover:from-burgundy-950 hover:to-magenta-800 text-white font-bold text-sm shadow-soft transition-all flex items-center justify-between disabled:opacity-50 active:scale-[0.98]"
          >
            <span>{item.isAvailable ? 'Add to Cart' : 'Currently Unavailable'}</span>
            <span>{formatCurrency(unitTotal * quantity)}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
