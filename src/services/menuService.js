import { INITIAL_MENU_ITEMS, INITIAL_CATEGORIES } from '../data/mockData';
import { storageClient, STORAGE_KEYS } from './storageClient';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { compressImageToDataUrl } from './storageService';

const DEFAULT_BY_ID = Object.fromEntries(INITIAL_MENU_ITEMS.map((m) => [m.id, m]));

const normalizeMenuItem = (item) => {
  const seed = DEFAULT_BY_ID[item.id];
  return {
    ...item,
    isFeatured:
      item.isFeatured !== undefined
        ? item.isFeatured
        : Boolean(seed?.isFeatured ?? item.isBestseller),
    unitsSold: item.unitsSold !== undefined ? item.unitsSold : seed?.unitsSold ?? (item.reviewCount || 80),
    isAvailable: item.isAvailable !== undefined ? item.isAvailable : true,
  };
};

const mapDbMenuItem = (row) => ({
  id: row.id,
  restaurantId: row.restaurant_id,
  categoryId: row.category_id,
  category: row.category_slug || 'starters',
  name: row.name,
  description: row.description || '',
  price: Number(row.price),
  costPrice: Number(row.cost_price || 0),
  image:
    row.image_url ||
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
  dietary: row.dietary === 'non_veg' ? 'non-veg' : row.dietary || 'veg',
  rating: Number(row.rating || 5),
  reviewCount: Number(row.review_count || 0),
  unitsSold: Number(row.units_sold || 0),
  isAvailable: Boolean(row.is_available),
  isFeatured: Boolean(row.is_featured),
  isBestseller: Boolean(row.is_bestseller),
  preparationTime: Number(row.preparation_time_minutes || 15),
  calories: row.calories ?? 420,
  allergens: Array.isArray(row.allergens) ? row.allergens : [],
  stockRemaining: Number(row.stock_remaining ?? 30),
});

export const menuService = {
  getCategories: () => INITIAL_CATEGORIES,

  getAll: () => {
    const items = storageClient.read(STORAGE_KEYS.MENU, INITIAL_MENU_ITEMS);
    return Array.isArray(items) ? items.map(normalizeMenuItem) : INITIAL_MENU_ITEMS;
  },

  saveAll: (items) => {
    storageClient.write(STORAGE_KEYS.MENU, items);
    return items;
  },

  fetchRemoteMenu: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const [{ data: items, error: itemsErr }, { data: cats, error: catsErr }] = await Promise.all([
      supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('created_at', { ascending: false }),
      supabase
        .from('categories')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
    ]);

    if (itemsErr) throw new Error(itemsErr.message || 'Failed fetching restaurant menu.');
    if (catsErr) throw new Error(catsErr.message || 'Failed fetching categories.');

    return {
      items: (items || []).map(mapDbMenuItem),
      categories: [
        { id: 'all', name: 'All Menu', icon: 'LayoutGrid' },
        ...(cats || []).map((c) => ({
          id: c.slug,
          dbId: c.id,
          name: c.name,
          icon: c.icon || 'Utensils',
        })),
      ],
    };
  },

  createRemoteItem: async (restaurantId, itemData) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('restaurant_id', restaurantId)
      .eq('slug', itemData.category || 'starters')
      .maybeSingle();

    const dbDietary = itemData.dietary === 'non-veg' ? 'non_veg' : itemData.dietary || 'veg';
    const { data, error } = await supabase
      .from('menu_items')
      .insert({
        restaurant_id: restaurantId,
        category_id: cat?.id || null,
        category_slug: itemData.category || 'starters',
        name: itemData.name,
        description: itemData.description || '',
        price: parseFloat(itemData.price),
        cost_price: parseFloat(itemData.costPrice || 0),
        image_url: itemData.image || null,
        dietary: dbDietary,
        is_available: itemData.isAvailable !== undefined ? itemData.isAvailable : true,
        is_featured: Boolean(itemData.isFeatured),
        is_bestseller: Boolean(itemData.isBestseller || itemData.isFeatured),
        preparation_time_minutes: parseInt(itemData.preparationTime || 15, 10),
        calories: parseInt(itemData.calories || 420, 10),
        stock_remaining: parseInt(itemData.stockRemaining ?? 30, 10),
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed saving menu item.');
    return mapDbMenuItem(data);
  },

  updateRemoteItem: async (restaurantId, updatedItem) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const dbDietary =
      updatedItem.dietary === 'non-veg' ? 'non_veg' : updatedItem.dietary || 'veg';

    const { data, error } = await supabase
      .from('menu_items')
      .update({
        category_slug: updatedItem.category,
        name: updatedItem.name,
        description: updatedItem.description,
        price: parseFloat(updatedItem.price),
        cost_price: parseFloat(updatedItem.costPrice || 0),
        image_url: updatedItem.image,
        dietary: dbDietary,
        is_available: Boolean(updatedItem.isAvailable),
        is_featured: Boolean(updatedItem.isFeatured),
        is_bestseller: Boolean(updatedItem.isBestseller || updatedItem.isFeatured),
        preparation_time_minutes: parseInt(updatedItem.preparationTime || 15, 10),
        calories: parseInt(updatedItem.calories || 400, 10),
        stock_remaining: parseInt(updatedItem.stockRemaining ?? 20, 10),
      })
      .eq('id', updatedItem.id)
      .eq('restaurant_id', restaurantId)
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed updating menu item.');
    return mapDbMenuItem(data);
  },

  patchRemoteFlags: async (restaurantId, itemId, fields) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('menu_items')
      .update(fields)
      .eq('id', itemId)
      .eq('restaurant_id', restaurantId)
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed updating menu status.');
    return mapDbMenuItem(data);
  },

  deleteRemoteItem: async (restaurantId, itemId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return;
    const { error } = await supabase
      .from('menu_items')
      .delete()
      .eq('id', itemId)
      .eq('restaurant_id', restaurantId);

    if (error) throw new Error(error.message || 'Failed deleting menu item.');
  },

  createItem: (currentItems, itemData) => {
    const newItem = {
      ...itemData,
      id: `menu-${Date.now()}`,
      rating: 5.0,
      reviewCount: 0,
      unitsSold: 0,
      isAvailable: itemData.isAvailable !== undefined ? itemData.isAvailable : true,
      isFeatured: Boolean(itemData.isFeatured),
      isBestseller: Boolean(itemData.isBestseller || itemData.isFeatured),
      stockRemaining: Number(itemData.stockRemaining ?? 30),
      price: parseFloat(itemData.price),
      costPrice: parseFloat(itemData.costPrice || 0),
      preparationTime: parseInt(itemData.preparationTime || 15, 10),
      calories: parseInt(itemData.calories || 420, 10),
    };
    const updated = [newItem, ...currentItems];
    storageClient.write(STORAGE_KEYS.MENU, updated);
    return { newItem, items: updated };
  },

  updateItem: (currentItems, updatedItem) => {
    const updated = currentItems.map((item) =>
      item.id === updatedItem.id
        ? {
            ...item,
            ...updatedItem,
            price: parseFloat(updatedItem.price),
            costPrice: parseFloat(updatedItem.costPrice || 0),
            preparationTime: parseInt(updatedItem.preparationTime || 15, 10),
            stockRemaining: parseInt(updatedItem.stockRemaining ?? 20, 10),
            calories: parseInt(updatedItem.calories || 400, 10),
          }
        : item
    );
    storageClient.write(STORAGE_KEYS.MENU, updated);
    return updated;
  },

  toggleAvailability: (currentItems, itemId) => {
    let toggledItem = null;
    const updated = currentItems.map((item) => {
      if (item.id === itemId) {
        toggledItem = { ...item, isAvailable: !item.isAvailable };
        return toggledItem;
      }
      return item;
    });
    storageClient.write(STORAGE_KEYS.MENU, updated);
    return { toggledItem, items: updated };
  },

  toggleFeatured: (currentItems, itemId) => {
    let toggledItem = null;
    const updated = currentItems.map((item) => {
      if (item.id === itemId) {
        toggledItem = { ...item, isFeatured: !item.isFeatured };
        return toggledItem;
      }
      return item;
    });
    storageClient.write(STORAGE_KEYS.MENU, updated);
    return { toggledItem, items: updated };
  },

  deleteItem: (currentItems, itemId) => {
    const updated = currentItems.filter((item) => item.id !== itemId);
    storageClient.write(STORAGE_KEYS.MENU, updated);
    return updated;
  },

  reset: () => {
    storageClient.write(STORAGE_KEYS.MENU, INITIAL_MENU_ITEMS);
    return INITIAL_MENU_ITEMS;
  },

  readImageAsDataUrl: (file) => compressImageToDataUrl(file),
};
