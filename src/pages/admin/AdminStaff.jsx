import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Mail,
  Phone,
  Clock,
  ShieldCheck,
  Edit3,
  Trash2,
  LayoutGrid,
  List,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';

const SYSTEM_ROLES = [
  { id: 'owner', label: 'Owner (Full Access)' },
  { id: 'admin', label: 'Manager / Admin' },
  { id: 'kitchen', label: 'Kitchen Staff (KDS)' },
  { id: 'staff', label: 'Floor / Barista Staff' },
];

export const AdminStaff = () => {
  const {
    staff,
    addStaffMember,
    updateStaffMember,
    updateStaffStatus,
    deleteStaffMember,
  } = useRestaurant();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewLayout, setViewLayout] = useState('grid'); // 'grid' | 'table'
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingStaff, setEditingStaff] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    role: '',
    systemRole: 'staff',
    category: 'Kitchen',
    email: '',
    phone: '',
    shift: 'Dinner Shift',
    status: 'On Duty',
  });

  const [formErrors, setFormErrors] = useState({});

  const handleOpenCreate = () => {
    setEditingStaff(null);
    setFormData({
      name: '',
      role: '',
      systemRole: 'staff',
      category: 'Kitchen',
      email: '',
      phone: '',
      shift: 'Dinner Shift',
      status: 'On Duty',
    });
    setFormErrors({});
    setModalMode('create');
  };

  const handleOpenEdit = (member) => {
    setEditingStaff(member);
    setFormData({
      name: member.name,
      role: member.role,
      systemRole: member.systemRole || 'staff',
      category: member.category,
      email: member.email,
      phone: member.phone || '',
      shift: member.shift,
      status: member.status,
    });
    setFormErrors({});
    setModalMode('edit');
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Full name is required';
    if (!formData.role.trim()) errors.role = 'Job role title is required';
    if (!formData.email.trim()) errors.email = 'Email address is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (modalMode === 'create') {
      addStaffMember(formData);
    } else if (modalMode === 'edit' && editingStaff) {
      updateStaffMember({
        ...editingStaff,
        ...formData,
      });
    }

    setModalMode(null);
  };

  const filteredStaff = staff.filter((s) => {
    const matchesCategory =
      categoryFilter === 'all' || s.category.toLowerCase() === categoryFilter.toLowerCase();
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const onDutyCount = staff.filter((s) => s.status === 'On Duty').length;
  const breakCount = staff.filter((s) => s.status === 'Break').length;
  const offDutyCount = staff.filter((s) => s.status === 'Off Duty').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Staff & Role Management
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            Assign permission roles, manage shift rosters, and control live duty statuses.
          </p>
        </div>

        <Button variant="primary" size="md" leftIcon={Plus} onClick={handleOpenCreate}>
          Add Staff Member
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">On Duty Now</span>
          <p className="text-2xl font-black text-emerald-700 mt-1.5">
            <AnimatedCounter value={onDutyCount} />
          </p>
          <span className="text-[11px] text-brand-textSecondary">Active across floor & kitchen</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">On Break</span>
          <p className="text-2xl font-black text-amber-600 mt-1.5">
            <AnimatedCounter value={breakCount} />
          </p>
          <span className="text-[11px] text-brand-textSecondary">Scheduled shift pause</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Off Duty / Total Team</span>
          <p className="text-2xl font-black text-burgundy-950 mt-1.5">
            {offDutyCount} / {staff.length}
          </p>
          <span className="text-[11px] text-brand-textSecondary">Total registered personnel</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {['all', 'Kitchen', 'Operations', 'Service', 'Beverage'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                categoryFilter === cat
                  ? 'bg-burgundy-800 text-white shadow-sm'
                  : 'bg-white text-brand-textSecondary hover:bg-lavender-100 border border-lavender-200'
              }`}
            >
              {cat === 'all' ? 'All Divisions' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-brand-textSecondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search staff, role or email..."
              className="pl-9 pr-4 py-2 bg-white border border-lavender-200 rounded-2xl text-xs sm:text-sm text-brand-textPrimary placeholder-brand-textSecondary/70 focus:outline-none focus:ring-2 focus:ring-magenta-500/30 w-full sm:w-64 shadow-sm"
            />
          </div>

          <div className="bg-white p-1 rounded-2xl border border-lavender-200 flex items-center shadow-sm">
            <button
              type="button"
              onClick={() => setViewLayout('grid')}
              title="Grid View"
              className={`p-1.5 rounded-xl transition-colors ${
                viewLayout === 'grid' ? 'bg-burgundy-800 text-white' : 'text-brand-textSecondary hover:bg-lavender-100'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('table')}
              title="Table View"
              className={`p-1.5 rounded-xl transition-colors ${
                viewLayout === 'table' ? 'bg-burgundy-800 text-white' : 'text-brand-textSecondary hover:bg-lavender-100'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {viewLayout === 'table' ? (
        <div className="bg-white rounded-3xl border border-lavender-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-lavender-50 border-b border-lavender-200 text-brand-textSecondary font-bold text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-5">Staff Member</th>
                  <th className="py-3.5 px-4">Role & Division</th>
                  <th className="py-3.5 px-4">Permission Access</th>
                  <th className="py-3.5 px-4">Shift</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender-100">
                {filteredStaff.map((person) => (
                  <tr key={person.id} className="hover:bg-lavender-50/50 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-brand-textPrimary">{person.name}</p>
                      <p className="text-[11px] text-brand-textSecondary">{person.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-magenta-700">{person.role}</p>
                      <span className="text-[10px] text-brand-textSecondary uppercase">{person.category}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={person.systemRole || 'staff'}
                        onChange={(e) => updateStaffMember({ ...person, systemRole: e.target.value })}
                        className="px-2.5 py-1 rounded-xl bg-lavender-50 border border-lavender-200 text-xs font-bold text-burgundy-950 focus:outline-none"
                      >
                        {SYSTEM_ROLES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-brand-textPrimary font-medium">{person.shift}</td>
                    <td className="py-3.5 px-4">
                      <select
                        value={person.status}
                        onChange={(e) => updateStaffStatus(person.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold border focus:outline-none ${
                          person.status === 'On Duty'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : person.status === 'Break'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-gray-100 text-gray-600 border-gray-200'
                        }`}
                      >
                        <option value="On Duty">On Duty</option>
                        <option value="Break">Break</option>
                        <option value="Off Duty">Off Duty</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(person)}
                        className="p-1.5 rounded-xl text-burgundy-900 hover:bg-lavender-100"
                        title="Edit Staff"
                      >
                        <Edit3 className="w-4 h-4 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(person)}
                        className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50"
                        title="Remove Staff"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredStaff.map((person) => {
            const isOnDuty = person.status === 'On Duty';
            const isBreak = person.status === 'Break';

            return (
              <motion.div
                key={person.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -3 }}
                className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm hover:shadow-elevated transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 text-white font-extrabold flex items-center justify-center text-sm shadow-sm">
                        {person.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .substring(0, 2)}
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-brand-textPrimary leading-tight">
                          {person.name}
                        </h3>
                        <p className="text-xs font-semibold text-magenta-700 mt-0.5">{person.role}</p>
                        <span className="text-[10px] text-brand-textSecondary uppercase font-medium">
                          {person.category} Division
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(person)}
                        className="p-1.5 rounded-xl text-brand-textSecondary hover:text-burgundy-900 hover:bg-lavender-100 transition-colors"
                        title="Edit Role & Details"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(person)}
                        className="p-1.5 rounded-xl text-brand-textSecondary hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove Staff"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1 text-xs text-brand-textSecondary">
                    <p className="flex items-center space-x-2">
                      <Mail className="w-3.5 h-3.5 text-burgundy-700" />
                      <span>{person.email}</span>
                    </p>
                    <p className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-magenta-600" />
                      <span>{person.phone || '+1 (555) 234-5678'}</span>
                    </p>
                  </div>

                  <div className="mt-4 p-3 bg-lavender-50 rounded-2xl text-xs space-y-2 border border-lavender-100">
                    <div className="flex justify-between items-center">
                      <span className="text-brand-textSecondary flex items-center space-x-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-burgundy-800" />
                        <span>Access Role:</span>
                      </span>
                      <select
                        value={person.systemRole || 'staff'}
                        onChange={(e) => updateStaffMember({ ...person, systemRole: e.target.value })}
                        className="px-2 py-0.5 rounded-lg bg-white border border-lavender-200 text-[11px] font-bold text-burgundy-950 focus:outline-none"
                      >
                        {SYSTEM_ROLES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-brand-textSecondary flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Scheduled Shift:</span>
                      </span>
                      <strong className="text-brand-textPrimary font-semibold">{person.shift}</strong>
                    </div>

                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-brand-textSecondary">Performance Rating:</span>
                      <span className="font-bold text-amber-700">⭐ {person.rating || '4.92'} / 5.0</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-lavender-100 flex items-center justify-between">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isOnDuty
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isBreak
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                  >
                    {person.status}
                  </span>

                  <div className="flex items-center space-x-1 text-xs">
                    <button
                      type="button"
                      onClick={() => updateStaffStatus(person.id, 'On Duty')}
                      className={`px-2 py-1 rounded-lg font-semibold transition-colors ${
                        isOnDuty ? 'bg-emerald-600 text-white' : 'text-brand-textSecondary hover:bg-lavender-100'
                      }`}
                    >
                      Duty
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStaffStatus(person.id, 'Break')}
                      className={`px-2 py-1 rounded-lg font-semibold transition-colors ${
                        isBreak ? 'bg-amber-500 text-white' : 'text-brand-textSecondary hover:bg-lavender-100'
                      }`}
                    >
                      Break
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStaffStatus(person.id, 'Off Duty')}
                      className={`px-2 py-1 rounded-lg font-semibold transition-colors ${
                        person.status === 'Off Duty'
                          ? 'bg-gray-700 text-white'
                          : 'text-brand-textSecondary hover:bg-lavender-100'
                      }`}
                    >
                      Off
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={modalMode === 'create' ? 'Add Staff Member' : 'Edit Staff Member & Role'}
        subtitle="Configure staff division, shift assignment, and terminal access level"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs sm:text-sm">
          <Input
            label="Full Name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Marco Pierre"
            error={formErrors.name}
          />

          <Input
            label="Job Role Title"
            required
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            placeholder="e.g. Line Chef - Wood Fired Pizza"
            error={formErrors.role}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-brand-textPrimary mb-1">System Permission</label>
              <select
                value={formData.systemRole}
                onChange={(e) => setFormData({ ...formData, systemRole: e.target.value })}
                className="w-full px-3 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs focus:outline-none"
              >
                {SYSTEM_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-textPrimary mb-1">Division</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs focus:outline-none"
              >
                <option value="Kitchen">Kitchen</option>
                <option value="Operations">Operations</option>
                <option value="Service">Service</option>
                <option value="Beverage">Beverage</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-brand-textPrimary mb-1">Shift</label>
              <select
                value={formData.shift}
                onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                className="w-full px-3 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs focus:outline-none"
              >
                <option value="Morning Shift">Morning Shift</option>
                <option value="Evening Shift">Evening Shift</option>
                <option value="Dinner Shift">Dinner Shift</option>
                <option value="Full Day">Full Day</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-textPrimary mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl text-xs focus:outline-none"
              >
                <option value="On Duty">On Duty</option>
                <option value="Break">Break</option>
                <option value="Off Duty">Off Duty</option>
              </select>
            </div>
          </div>

          <Input
            label="Email Address"
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="marco@auradining.com"
            error={formErrors.email}
          />

          <Input
            label="Phone Number"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+1 (555) 234-5678"
          />

          <div className="flex justify-end space-x-2 pt-3 border-t border-lavender-200">
            <Button type="button" variant="ghost" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {modalMode === 'create' ? 'Save Staff Member' : 'Update Staff Member'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteStaffMember(deleteTarget.id);
        }}
        title="Remove Staff Member?"
        message={`Are you sure you want to remove ${deleteTarget?.name} from the restaurant roster?`}
        confirmLabel="Remove Member"
      />
    </div>
  );
};
