// Ingredient & Kitchen Pantry Inventory Service (Demo + Multi-Tenant Supabase)
import { storageClient, STORAGE_KEYS } from './storageClient';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const INVENTORY_STORAGE_KEY = 'aura_inventory_v1';

const INITIAL_INVENTORY = [
  {
    id: 'INV-01',
    sku: 'ING-WAGYU-M9',
    ingredientName: 'Wagyu Ribeye M9+ Subprimal',
    category: 'Proteins',
    unit: 'kg',
    currentStock: 14.5,
    minThreshold: 5.0,
    unitCost: 82.0,
    supplierName: 'Hokkaido Prime Imports',
  },
  {
    id: 'INV-02',
    sku: 'ING-TRUFFLE-BLK',
    ingredientName: 'Black Winter Truffle',
    category: 'Specialty',
    unit: 'g',
    currentStock: 320,
    minThreshold: 100,
    unitCost: 2.4,
    supplierName: 'Perigord Farms',
  },
  {
    id: 'INV-03',
    sku: 'ING-FLOUR-00',
    ingredientName: '00 Caputo Sourdough Flour',
    category: 'Dry Goods',
    unit: 'kg',
    currentStock: 42,
    minThreshold: 10,
    unitCost: 3.1,
    supplierName: 'Napoli Millers',
  },
];

const mapDbInventory = (row) => ({
  id: row.id,
  restaurantId: row.restaurant_id,
  sku: row.sku,
  ingredientName: row.ingredient_name,
  category: row.category,
  unit: row.unit,
  currentStock: Number(row.current_stock),
  minThreshold: Number(row.min_threshold),
  unitCost: Number(row.unit_cost),
  supplierName: row.supplier_name || '',
  lastRestockedAt: row.last_restocked_at,
});

export const inventoryService = {
  getAll: () => storageClient.read(INVENTORY_STORAGE_KEY, INITIAL_INVENTORY),

  fetchRemoteInventory: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('ingredient_name', { ascending: true });

    if (error) throw new Error(error.message || 'Failed loading inventory.');
    return (data || []).map(mapDbInventory);
  },

  upsertRemoteItem: async (restaurantId, item) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('inventory')
      .upsert(
        {
          ...(item.id && !String(item.id).startsWith('INV-') ? { id: item.id } : {}),
          restaurant_id: restaurantId,
          sku: item.sku,
          ingredient_name: item.ingredientName,
          category: item.category || 'Produce',
          unit: item.unit || 'units',
          current_stock: Number(item.currentStock || 0),
          min_threshold: Number(item.minThreshold || 5),
          unit_cost: Number(item.unitCost || 0),
          supplier_name: item.supplierName || '',
          last_restocked_at: new Date().toISOString(),
        },
        { onConflict: 'restaurant_id,sku' }
      )
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed saving inventory item.');
    return mapDbInventory(data);
  },

  restockLocal: (currentList, id, delta) => {
    const updated = currentList.map((i) =>
      i.id === id ? { ...i, currentStock: Math.max(0, Number(i.currentStock) + delta) } : i
    );
    storageClient.write(INVENTORY_STORAGE_KEY, updated);
    return updated;
  },

  reset: () => {
    storageClient.write(INVENTORY_STORAGE_KEY, INITIAL_INVENTORY);
    return INITIAL_INVENTORY;
  },
};

export { STORAGE_KEYS };
