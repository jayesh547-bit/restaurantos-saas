import { INITIAL_STAFF } from '../data/mockData';
import { storageClient, STORAGE_KEYS } from './storageClient';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const DEFAULT_STAFF_BY_ID = Object.fromEntries(INITIAL_STAFF.map((s) => [s.id, s]));

const normalizeStaff = (member) => {
  const seed = DEFAULT_STAFF_BY_ID[member.id];
  return {
    ...member,
    systemRole: member.systemRole || seed?.systemRole || 'staff',
  };
};

const mapDbStaff = (row) =>
  normalizeStaff({
    id: row.id,
    restaurantId: row.restaurant_id,
    name: row.name,
    role: row.role,
    systemRole: row.system_role || 'kitchen_staff',
    category: row.category || 'Service',
    email: row.email,
    phone: row.phone || '',
    shift: row.shift || 'Morning Shift',
    status: row.status || 'On Duty',
    rating: Number(row.rating || 4.9),
    ordersPrepared: Number(row.orders_prepared || 0),
  });

const mapRoleToDbEnum = (systemRole) => {
  if (['owner', 'admin', 'kitchen_staff', 'waiter', 'customer'].includes(systemRole)) {
    return systemRole;
  }
  if (systemRole === 'manager') return 'admin';
  if (systemRole === 'kitchen') return 'kitchen_staff';
  return 'waiter';
};

export const staffService = {
  getAll: () => {
    const list = storageClient.read(STORAGE_KEYS.STAFF, INITIAL_STAFF);
    return Array.isArray(list) ? list.map(normalizeStaff) : INITIAL_STAFF;
  },

  fetchRemoteStaff: async (restaurantId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('staff')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message || 'Failed loading staff roster.');
    return (data || []).map(mapDbStaff);
  },

  createRemoteMember: async (restaurantId, newStaff) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('staff')
      .insert({
        restaurant_id: restaurantId,
        name: newStaff.name,
        role: newStaff.role,
        system_role: mapRoleToDbEnum(newStaff.systemRole),
        category: newStaff.category || 'Service',
        email: newStaff.email,
        phone: newStaff.phone || '',
        shift: newStaff.shift || 'Morning Shift',
        status: newStaff.status || 'On Duty',
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed adding staff member.');
    return mapDbStaff(data);
  },

  updateRemoteMember: async (restaurantId, updatedMember) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return null;
    const { data, error } = await supabase
      .from('staff')
      .update({
        name: updatedMember.name,
        role: updatedMember.role,
        system_role: mapRoleToDbEnum(updatedMember.systemRole),
        category: updatedMember.category || 'Service',
        email: updatedMember.email,
        phone: updatedMember.phone || '',
        shift: updatedMember.shift,
        status: updatedMember.status,
      })
      .eq('id', updatedMember.id)
      .eq('restaurant_id', restaurantId)
      .select('*')
      .single();

    if (error) throw new Error(error.message || 'Failed updating staff profile.');
    return mapDbStaff(data);
  },

  deleteRemoteMember: async (restaurantId, staffId) => {
    if (!isSupabaseConfigured || !supabase || !restaurantId) return;
    const { error } = await supabase
      .from('staff')
      .delete()
      .eq('id', staffId)
      .eq('restaurant_id', restaurantId);

    if (error) throw new Error(error.message || 'Failed removing staff member.');
  },

  createMember: (currentStaff, newStaff) => {
    const created = {
      ...newStaff,
      id: `STF-${String(currentStaff.length + 1).padStart(2, '0')}`,
      systemRole: newStaff.systemRole || 'staff',
      rating: 5.0,
      ordersPrepared: 0,
    };
    const updated = [...currentStaff, created];
    storageClient.write(STORAGE_KEYS.STAFF, updated);
    return { member: created, staff: updated };
  },

  updateMember: (currentStaff, updatedMember) => {
    const updated = currentStaff.map((s) =>
      s.id === updatedMember.id ? { ...s, ...updatedMember } : s
    );
    storageClient.write(STORAGE_KEYS.STAFF, updated);
    return updated;
  },

  updateStatus: (currentStaff, staffId, status) => {
    const updated = currentStaff.map((s) =>
      s.id === staffId ? { ...s, status } : s
    );
    storageClient.write(STORAGE_KEYS.STAFF, updated);
    return updated;
  },

  deleteMember: (currentStaff, staffId) => {
    const updated = currentStaff.filter((s) => s.id !== staffId);
    storageClient.write(STORAGE_KEYS.STAFF, updated);
    return updated;
  },

  reset: () => {
    storageClient.write(STORAGE_KEYS.STAFF, INITIAL_STAFF);
    return INITIAL_STAFF;
  },
};
