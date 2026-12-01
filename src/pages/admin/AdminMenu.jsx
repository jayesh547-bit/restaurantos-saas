import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Upload,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { storageService } from '../../services/storageService';
import { formatCurrency } from '../../lib/utils';
import { INITIAL_CATEGORIES } from '../../data/mockData';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

const DEFAULT_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80';

export const AdminMenu = () => {
  const {
    activeRestaurantId,
    menuItems,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuItemAvailability,
    toggleMenuItemFeatured,
    addNotification,
  } = useRestaurant();

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [activeItem, setActiveItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isUploadingImg, setIsUploadingImg] = useState(false);
  const [isDraggingImg, setIsDraggingImg] = useState(false);

  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    category: 'starters',
    price: '',
    costPrice: '',
    description: '',
    image: DEFAULT_FOOD_IMG,
    dietary: 'veg',
    preparationTime: 15,
    isFeatured: false,
    isBestseller: false,
    isAvailable: true,
    stockRemaining: 30,
    calories: 400,
  });

  const [formErrors, setFormErrors] = useState({});

  const handleOpenCreate = () => {
    setActiveItem(null);
    setFormData({
      name: '',
      category: 'starters',
      price: '',
      costPrice: '',
      description: '',
      image: DEFAULT_FOOD_IMG,
      dietary: 'veg',
      preparationTime: 15,
      isFeatured: false,
      isBestseller: false,
      isAvailable: true,
      stockRemaining: 25,
      calories: 420,
    });
    setFormErrors({});
    setModalMode('create');
  };

  const handleOpenEdit = (item) => {
    setActiveItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      price: item.price,
      costPrice: item.costPrice || (item.price * 0.3).toFixed(2),
      description: item.description,
      image: item.image,
      dietary: item.dietary,
      preparationTime: item.preparationTime || 15,
      isFeatured: Boolean(item.isFeatured),
      isBestseller: Boolean(item.isBestseller),
      isAvailable: item.isAvailable !== undefined ? item.isAvailable : true,
      stockRemaining: item.stockRemaining ?? 20,
      calories: item.calories || 400,
    });
    setFormErrors({});
    setModalMode('edit');
  };

  const processImageFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addNotification('Invalid Image', 'Please select a valid PNG, JPG, or WEBP file.', 'warning');
      return;
    }

    setIsUploadingImg(true);
    try {
      const uploaded = await storageService.uploadFoodImage(file, activeRestaurantId);
      setFormData((prev) => ({ ...prev, image: uploaded.url }));
      addNotification(
        'Image Uploaded',
        uploaded.storage === 'supabase'
          ? 'Dish image uploaded to Supabase Storage bucket.'
          : 'Food photo compressed and previewed in demo mode.',
        'success'
      );
    } catch (err) {
      addNotification('Upload Failed', err?.message || 'Unable to read image file.', 'warning');
    } finally {
      setIsUploadingImg(false);
    }
  };

  const handleImageFileSelect = (e) => {
    const file = e.target.files?.[0];
    processImageFile(file);
  };

  const handleDropImage = (e) => {
    e.preventDefault();
    setIsDraggingImg(false);
    const file = e.dataTransfer?.files?.[0];
    processImageFile(file);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Item title is required';
    if (!formData.price || isNaN(formData.price) || Number(formData.price) <= 0) {
      errors.price = 'Valid selling price is required';
    }
    if (!formData.description.trim()) errors.description = 'Description is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (modalMode === 'create') {
      addMenuItem(formData);
    } else if (modalMode === 'edit' && activeItem) {
      updateMenuItem({
        ...activeItem,
        ...formData,
      });
    }

    setModalMode(null);
  };

  const filteredItems = menuItems.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesFeatured = !featuredOnly || Boolean(item.isFeatured);
    const matchesAvail =
      availabilityFilter === 'all' ||
      (availabilityFilter === 'available' && item.isAvailable) ||
      (availabilityFilter === 'unavailable' && !item.isAvailable);
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesFeatured && matchesAvail && matchesSearch;
  });

  const featuredCount = menuItems.filter((i) => i.isFeatured).length;
  const unavailableCount = menuItems.filter((i) => !i.isAvailable).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Menu Management & Catalog
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            {menuItems.length} total dishes • {featuredCount} featured • {unavailableCount} marked unavailable
          </p>
        </div>

        <Button variant="primary" size="md" leftIcon={Plus} onClick={handleOpenCreate}>
          Add Food Item
        </Button>
      </div>

      {/* Category Pills & Search / Toggles */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {INITIAL_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                  isActive
                    ? 'bg-burgundy-800 text-white shadow-sm'
                    : 'bg-white text-brand-textSecondary hover:bg-lavender-100 border border-lavender-200'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setFeaturedOnly(!featuredOnly)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold border transition-all ${
                featuredOnly
                  ? 'bg-magenta-600 text-white border-magenta-600 shadow-sm'
                  : 'bg-white text-brand-textSecondary border-lavender-200 hover:bg-lavender-50'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${featuredOnly ? 'fill-white' : 'text-magenta-600'}`} />
              <span>Featured Only ({featuredCount})</span>
            </button>

            <div className="bg-white p-1 rounded-xl border border-lavender-200 flex font-semibold">
              {[
                { id: 'all', label: 'All' },
                { id: 'available', label: 'Available' },
                { id: 'unavailable', label: '86ed / Out' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvailabilityFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-lg transition-colors ${
                    availabilityFilter === opt.id
                      ? 'bg-burgundy-800 text-white'
                      : 'text-brand-textSecondary hover:text-burgundy-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-brand-textSecondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search dish or ingredient..."
              className="pl-9 pr-4 py-2 bg-white border border-lavender-200 rounded-2xl text-xs sm:text-sm text-brand-textPrimary placeholder-brand-textSecondary/70 focus:outline-none focus:ring-2 focus:ring-magenta-500/30 w-full sm:w-72 shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Food Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredItems.map((item) => {
          const isLowStock = (item.stockRemaining || 0) <= 10;
          const margin =
            item.costPrice && item.price > 0
              ? Math.round(((item.price - item.costPrice) / item.price) * 100)
              : 68;

          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -3 }}
              className={`bg-white rounded-3xl overflow-hidden border transition-all shadow-sm hover:shadow-elevated flex flex-col justify-between ${
                !item.isAvailable ? 'opacity-70 border-gray-300' : 'border-lavender-200'
              }`}
            >
              <div>
                {/* Image & Overlays */}
                <div className="relative h-44 w-full overflow-hidden bg-lavender-100">
                  <img
                    src={item.image || DEFAULT_FOOD_IMG}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {item.isFeatured && (
                      <span className="px-2.5 py-0.5 rounded-full bg-magenta-600/95 backdrop-blur-md text-white text-[10px] font-bold shadow-sm flex items-center space-x-1">
                        <Star className="w-2.5 h-2.5 fill-white" />
                        <span>Featured</span>
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-sm ${
                        item.dietary === 'veg'
                          ? 'bg-emerald-600/90 text-white'
                          : item.dietary === 'vegan'
                          ? 'bg-teal-600/90 text-white'
                          : 'bg-amber-600/90 text-white'
                      }`}
                    >
                      {item.dietary?.toUpperCase()}
                    </span>
                  </div>

                  {/* Quick Featured & Availability Controls */}
                  <div className="absolute top-3 right-3 flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => toggleMenuItemFeatured(item.id)}
                      title={item.isFeatured ? 'Unmark Featured' : 'Mark as Featured'}
                      className={`p-1.5 rounded-full backdrop-blur-md shadow-sm transition-colors ${
                        item.isFeatured
                          ? 'bg-magenta-600 text-white'
                          : 'bg-white/90 text-brand-textSecondary hover:text-magenta-600'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${item.isFeatured ? 'fill-white' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleMenuItemAvailability(item.id)}
                      title={item.isAvailable ? 'Click to Mark Unavailable' : 'Click to Mark Available'}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold backdrop-blur-md shadow-sm flex items-center space-x-1 ${
                        item.isAvailable
                          ? 'bg-white/90 text-emerald-700 hover:bg-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {item.isAvailable ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{item.isAvailable ? 'Available' : '86ed / Out'}</span>
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-magenta-700">
                        {INITIAL_CATEGORIES.find((c) => c.id === item.category)?.name || item.category}
                      </span>
                      <h3 className="font-bold text-base text-brand-textPrimary leading-snug mt-0.5">
                        {item.name}
                      </h3>
                      <p className="text-xs text-brand-textSecondary mt-1 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Stock & Margin telemetry */}
                  <div className="mt-4 pt-3 border-t border-lavender-100 grid grid-cols-3 gap-2 text-[11px]">
                    <div className="p-2 bg-lavender-50 rounded-xl">
                      <span className="text-brand-textSecondary block">Selling</span>
                      <strong className="text-burgundy-900 font-bold">{formatCurrency(item.price)}</strong>
                    </div>
                    <div className="p-2 bg-lavender-50 rounded-xl">
                      <span className="text-brand-textSecondary block">Margin</span>
                      <strong className="text-emerald-700 font-bold">~{margin}%</strong>
                    </div>
                    <div className={`p-2 rounded-xl ${isLowStock ? 'bg-amber-50 text-amber-800' : 'bg-lavender-50'}`}>
                      <span className="text-brand-textSecondary block">Stock</span>
                      <strong className="font-bold">{item.stockRemaining} units</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="px-5 pb-4 pt-2 flex items-center justify-between border-t border-lavender-100">
                <span className="text-[11px] text-brand-textSecondary">
                  Prep: ~{item.preparationTime} mins
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-burgundy-900 hover:bg-lavender-100 transition-colors"
                    title="Edit Dish"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded-xl text-brand-textSecondary hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete Dish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Add / Edit Dish Modal */}
      <Modal
        isOpen={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={modalMode === 'create' ? 'Add New Culinary Dish' : 'Edit Dish Details'}
        subtitle="Configure pricing, category, image upload, and availability"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs sm:text-sm">
          {/* Drag-and-drop Image Upload & Live Preview */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingImg(true);
            }}
            onDragLeave={() => setIsDraggingImg(false)}
            onDrop={handleDropImage}
            className={`p-4 rounded-2xl border-2 border-dashed transition-colors flex flex-col sm:flex-row items-center gap-4 ${
              isDraggingImg
                ? 'border-magenta-500 bg-magenta-50/50'
                : 'border-lavender-300 bg-lavender-50'
            }`}
          >
            <div className="w-28 h-24 rounded-2xl overflow-hidden bg-white border border-lavender-200 shrink-0 shadow-sm">
              <img
                src={formData.image || DEFAULT_FOOD_IMG}
                alt="Food preview"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={Upload}
                  isLoading={isUploadingImg}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload Food Photo
                </Button>
                <span className="text-[11px] text-brand-textSecondary">or drag & drop PNG/JPG</span>
              </div>

              <input
                type="text"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                placeholder="Or paste image URL (https://...)"
                className="w-full px-3 py-1.5 bg-white border border-lavender-200 rounded-xl text-xs focus:outline-none focus:border-magenta-500"
              />
            </div>
          </div>

          <Input
            label="Dish Name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Pan-Seared Chilean Sea Bass"
            error={formErrors.name}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-brand-textPrimary mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:border-magenta-500"
              >
                {INITIAL_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-textPrimary mb-1">Dietary Classification</label>
              <select
                value={formData.dietary}
                onChange={(e) => setFormData({ ...formData, dietary: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:border-magenta-500"
              >
                <option value="veg">Vegetarian</option>
                <option value="non-veg">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Selling Price ($)"
              type="number"
              step="0.01"
              required
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              placeholder="24.00"
              error={formErrors.price}
            />

            <Input
              label="Food Cost ($)"
              type="number"
              step="0.01"
              value={formData.costPrice}
              onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
              placeholder="6.50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-textPrimary mb-1">
              Description <span className="text-magenta-600">*</span>
            </label>
            <textarea
              rows="3"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Ingredients, preparation technique, flavor profile..."
              className="w-full px-4 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:border-magenta-500"
            />
            {formErrors.description && (
              <p className="text-rose-600 text-xs mt-1">{formErrors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center pt-1">
            <Input
              label="Stock Units"
              type="number"
              value={formData.stockRemaining}
              onChange={(e) => setFormData({ ...formData, stockRemaining: e.target.value })}
            />
            <Input
              label="Prep (min)"
              type="number"
              value={formData.preparationTime}
              onChange={(e) => setFormData({ ...formData, preparationTime: e.target.value })}
            />
            <label className="flex items-center space-x-2 pt-5 cursor-pointer text-xs font-bold text-brand-textPrimary">
              <input
                type="checkbox"
                checked={formData.isFeatured}
                onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                className="w-4 h-4 text-magenta-600 rounded"
              />
              <span>Featured</span>
            </label>
            <label className="flex items-center space-x-2 pt-5 cursor-pointer text-xs font-bold text-brand-textPrimary">
              <input
                type="checkbox"
                checked={formData.isAvailable}
                onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span>Available</span>
            </label>
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-lavender-200">
            <Button type="button" variant="ghost" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {modalMode === 'create' ? 'Create Food Item' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMenuItem(deleteTarget.id);
        }}
        title="Delete Menu Item?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from the menu catalog?`}
        confirmLabel="Delete Dish"
      />
    </div>
  );
};
