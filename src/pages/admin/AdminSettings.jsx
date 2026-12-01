import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings, 
  Store, 
  DollarSign, 
  Percent, 
  Volume2, 
  VolumeX, 
  Database, 
  ShieldCheck, 
  RotateCcw, 
  CheckCircle2, 
  Clock, 
  Sparkles,
  Save,
  Upload,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { isSupabaseConfigured, getSupabaseConfigStatus } from '../../lib/supabase';
import { storageService } from '../../services/storageService';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export const AdminSettings = () => {
  const { activeRestaurantId, settings, setSettings, resetDemoData, addNotification } = useRestaurant();
  const [formData, setFormData] = useState({ ...settings });
  const [showSupabaseInfo, setShowSupabaseInfo] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const supabaseStatus = getSupabaseConfigStatus();

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const uploaded = await storageService.uploadRestaurantLogo(file, activeRestaurantId);
      setFormData((prev) => ({ ...prev, logoUrl: uploaded.url }));
      setSettings((prev) => ({ ...prev, logoUrl: uploaded.url }));
      addNotification(
        'Logo Updated',
        uploaded.storage === 'supabase'
          ? 'Logo uploaded to restaurant-logos Storage bucket.'
          : 'Logo updated in local demo mode.',
        'success'
      );
    } catch (err) {
      addNotification('Logo Upload Failed', err?.message || 'Unable to upload logo.', 'warning');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSettings(formData);
    addNotification('Settings Updated', 'Restaurant operational preferences saved.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Store Profile & System Settings
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            Configure taxation, kitchen audio chimes, operating hours, and cloud database parameters.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center space-x-2 px-5 py-2.5 rounded-2xl bg-burgundy-800 hover:bg-burgundy-900 text-white text-xs sm:text-sm font-bold shadow-soft transition-all"
        >
          <Save className="w-4 h-4" />
          <span>Save Configuration</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form: Profile & Rates (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Restaurant Profile Card */}
          <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-lavender-100">
              <div className="p-2.5 rounded-2xl bg-burgundy-50 text-burgundy-800">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-brand-textPrimary">Branding & Identity</h3>
                <p className="text-xs text-brand-textSecondary">Displayed on guest mobile menu and printed bills</p>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              {/* Restaurant Logo Storage Uploader */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-lavender-50 border border-lavender-200">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-lavender-200 flex items-center justify-center overflow-hidden shrink-0">
                    {formData.logoUrl ? (
                      <img src={formData.logoUrl} alt="Restaurant Logo" className="w-full h-full object-cover" />
                    ) : (
                      <Store className="w-5 h-5 text-burgundy-800" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-xs text-brand-textPrimary">Restaurant Logo</p>
                    <p className="text-[11px] text-brand-textSecondary">
                      {isSupabaseConfigured
                        ? 'Uploads directly to Supabase `restaurant-logos` bucket'
                        : 'Stored locally until Supabase Storage is connected'}
                    </p>
                  </div>
                </div>
                <label className="cursor-pointer inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-lavender-100 border border-lavender-200 text-xs font-bold text-burgundy-900 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block font-bold text-brand-textPrimary mb-1">Restaurant Name</label>
                <input
                  type="text"
                  value={formData.restaurantName}
                  onChange={(e) => setFormData({ ...formData, restaurantName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-brand-textPrimary mb-1">Tagline</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-brand-textPrimary mb-1">Currency Code</label>
                  <input
                    type="text"
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-brand-textPrimary mb-1">Currency Symbol</label>
                  <input
                    type="text"
                    value={formData.currencySymbol}
                    onChange={(e) => setFormData({ ...formData, currencySymbol: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tax, Service Fee & Automation */}
          <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-lavender-100">
              <div className="p-2.5 rounded-2xl bg-magenta-50 text-magenta-700">
                <Percent className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-brand-textPrimary">Taxes & Automated Service Fees</h3>
                <p className="text-xs text-brand-textSecondary">Applied to customer checkout calculations</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-brand-textPrimary mb-1">State / VAT Tax Rate (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.taxRate}
                  onChange={(e) => setFormData({ ...formData, taxRate: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-brand-textPrimary mb-1">Dine-In Service Fee (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.serviceChargeRate}
                  onChange={(e) => setFormData({ ...formData, serviceChargeRate: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2.5 bg-lavender-50 border border-lavender-200 rounded-2xl focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-lavender-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm text-brand-textPrimary">Kitchen Chime & Audio Alerts</h4>
                  <p className="text-xs text-brand-textSecondary">Play synthesizer bell whenever new order arrives</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, enableAudioAlerts: !formData.enableAudioAlerts })}
                  className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                    formData.enableAudioAlerts ? 'bg-burgundy-800' : 'bg-gray-200'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      formData.enableAudioAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <h4 className="font-bold text-sm text-brand-textPrimary">Auto-Accept Orders to Kitchen</h4>
                  <p className="text-xs text-brand-textSecondary">Bypasses host confirmation and directly tickets to line chefs</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, autoAcceptOrders: !formData.autoAcceptOrders })}
                  className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                    formData.autoAcceptOrders ? 'bg-burgundy-800' : 'bg-gray-200'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      formData.autoAcceptOrders ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Supabase & Factory Reset (1 Col) */}
        <div className="space-y-6">
          {/* Supabase Connection Status Card */}
          <div className="bg-white rounded-3xl p-6 border border-lavender-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-lavender-100">
              <div className="p-2.5 rounded-2xl bg-indigo-50 text-indigo-700">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-brand-textPrimary">Supabase Backend</h3>
                <p className="text-xs text-brand-textSecondary">Persistent Cloud PostgreSQL</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-brand-textSecondary">Engine Mode:</span>
                <span className="font-bold text-burgundy-950">{supabaseStatus.mode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-textSecondary">Cross-Tab Bus:</span>
                <span className="font-bold text-emerald-700">BroadcastChannel Active</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-textSecondary">Cloud Status:</span>
                <span className={`font-bold ${isSupabaseConfigured ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {isSupabaseConfigured ? 'Connected' : 'Local Storage Demo Mode'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-brand-textSecondary/80 leading-relaxed pt-2 border-t border-lavender-100">
              Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` and run the SQL migrations in `supabase/migrations/`.
            </p>

            <button
              type="button"
              onClick={() => setShowSupabaseInfo(!showSupabaseInfo)}
              className="w-full py-2 rounded-xl bg-lavender-100 hover:bg-lavender-200 text-burgundy-900 font-bold text-xs transition-colors"
            >
              {showSupabaseInfo ? 'Hide Migration Guide' : 'View Migration & Seed Paths'}
            </button>

            {showSupabaseInfo && (
              <div className="p-3 bg-lavender-50 rounded-2xl border border-lavender-200 text-[10px] space-y-1 font-mono text-brand-textSecondary">
                <p className="font-sans font-bold text-burgundy-950">Run in order:</p>
                <code className="block">supabase/migrations/0001_initial_schema.sql</code>
                <code className="block">supabase/migrations/0002_rls_and_security.sql</code>
                <code className="block">supabase/migrations/0003_storage_buckets.sql</code>
                <code className="block">supabase/seed.sql</code>
                <p className="font-sans pt-1">See `docs/SUPABASE_SETUP.md` for full guide.</p>
              </div>
            )}
          </div>

          {/* Danger Zone: Factory Reset */}
          <div className="bg-white rounded-3xl p-6 border border-rose-200 shadow-sm space-y-3">
            <h4 className="font-bold text-sm text-rose-700 flex items-center space-x-1.5">
              <RotateCcw className="w-4 h-4" />
              <span>Factory Reset Demo Data</span>
            </h4>
            <p className="text-xs text-brand-textSecondary leading-relaxed">
              Clear all orders created in this browser session and restore initial chef specialties, tables, and sample patrons.
            </p>
            <button
              type="button"
              onClick={() => setIsResetConfirmOpen(true)}
              className="w-full py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-colors"
            >
              Reset Session Data
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Factory Reset Demo Data?"
        message="This will clear all orders, menu edits, and carts created in this browser session and restore initial demo defaults."
        confirmLabel="Reset Session"
      />
    </div>
  );
};
