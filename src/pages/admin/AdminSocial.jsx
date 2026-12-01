import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Share2, 
  Instagram, 
  Sparkles, 
  TrendingUp, 
  Plus, 
  Calendar, 
  Heart, 
  MessageCircle, 
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
  Image as ImageIcon
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';

export const AdminSocial = () => {
  const { socialCampaigns, settings, setSettings, addNotification } = useRestaurant();
  const [campaigns, setCampaigns] = useState(socialCampaigns);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInstagramLinked, setIsInstagramLinked] = useState(true);

  const [formData, setFormData] = useState({
    title: '',
    platform: 'Instagram',
    caption: '',
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    status: 'Scheduled'
  });

  const handleCreatePost = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const newPost = {
      id: `soc-${Date.now()}`,
      ...formData,
      engagement: '0 Likes • 0 Shares',
      reach: 'Projected 5k Foodies',
      attributedBookings: 0
    };

    setCampaigns([newPost, ...campaigns]);
    setIsModalOpen(false);
    addNotification('Social Campaign Scheduled', `Post "${formData.title}" queued for publishing.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-brand-textPrimary">
            Social Media & Promotional Campaigns
          </h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary mt-0.5">
            Coordinate Instagram reels, festive tasting menus, and track table booking conversions.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-burgundy-800 hover:bg-burgundy-900 text-white text-xs sm:text-sm font-bold shadow-soft transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Promo Campaign</span>
        </button>
      </div>

      {/* Instagram API Integration Status Box (Requirement 12: "Clearly mark integrations that require external API credentials") */}
      <div className="p-5 rounded-3xl bg-white border border-lavender-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Instagram className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-base text-brand-textPrimary">
                @auradining.official (Instagram Business)
              </h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isInstagramLinked ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-600'
              }`}>
                {isInstagramLinked ? 'Meta Graph API Connected' : 'Unlinked'}
              </span>
            </div>
            <p className="text-xs text-brand-textSecondary mt-0.5 max-w-xl">
              Syncs stories, reservation bio links, and tracks guest story tags automatically. External Meta Graph token required for live auto-publishing.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setIsInstagramLinked(!isInstagramLinked);
              addNotification(
                !isInstagramLinked ? 'Instagram Reconnected' : 'Instagram Token Revoked',
                !isInstagramLinked ? 'Meta Graph API token refreshed.' : 'Social sync paused.',
                'info'
              );
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
              isInstagramLinked
                ? 'bg-lavender-100 text-burgundy-900 border-lavender-200 hover:bg-lavender-200'
                : 'bg-burgundy-800 text-white border-burgundy-800 hover:bg-burgundy-900'
            }`}
          >
            {isInstagramLinked ? 'Configure API Token' : 'Connect Instagram'}
          </button>
        </div>
      </div>

      {/* Engagement Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Monthly Social Impressions</span>
          <p className="text-2xl font-black text-burgundy-950 mt-2">43.4k</p>
          <span className="text-[11px] text-emerald-700 font-medium">+22% month-over-month</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Attributed Dine-In Bookings</span>
          <p className="text-2xl font-black text-magenta-700 mt-2">57 tables</p>
          <span className="text-[11px] text-brand-textSecondary">Tracked via QR bio link</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-lavender-200 shadow-sm">
          <span className="text-xs font-semibold text-brand-textSecondary">Campaign ROI</span>
          <p className="text-2xl font-black text-emerald-700 mt-2">12.4x</p>
          <span className="text-[11px] text-emerald-800 font-medium">Estimated revenue generated</span>
        </div>
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {campaigns.map((camp) => (
          <motion.div
            key={camp.id}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl overflow-hidden border border-lavender-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="relative h-48 w-full bg-lavender-100 overflow-hidden">
                <img
                  src={camp.image}
                  alt={camp.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-bold flex items-center space-x-1">
                    <Instagram className="w-3.5 h-3.5 text-rose-400" />
                    <span>{camp.platform}</span>
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
                    camp.status === 'Active' ? 'bg-emerald-600/90 text-white' : 'bg-amber-600/90 text-white'
                  }`}>
                    {camp.status}
                  </span>
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-bold text-base text-brand-textPrimary">{camp.title}</h3>
                <p className="text-xs text-brand-textSecondary mt-2 italic line-clamp-2 leading-relaxed">
                  "{camp.caption}"
                </p>

                <div className="mt-4 pt-3 border-t border-lavender-100 grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-lavender-50 rounded-2xl">
                    <span className="text-[10px] text-brand-textSecondary block uppercase font-medium">Engagement</span>
                    <strong className="text-burgundy-950 font-bold">{camp.engagement}</strong>
                  </div>
                  <div className="p-2.5 bg-lavender-50 rounded-2xl">
                    <span className="text-[10px] text-brand-textSecondary block uppercase font-medium">Bookings</span>
                    <strong className="text-magenta-700 font-bold">{camp.attributedBookings} tables</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 pb-4 pt-2 border-t border-lavender-100 flex items-center justify-between text-xs">
              <span className="text-brand-textSecondary">{camp.reach}</span>
              <button
                onClick={() => addNotification('Campaign Details', `Viewing analytics for ${camp.title}`, 'info')}
                className="text-burgundy-900 font-bold hover:text-magenta-600 transition-colors"
              >
                View Analytics →
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* New Promo Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy-950/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl border border-lavender-200 w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-lavender-200">
              <h3 className="font-extrabold text-lg text-burgundy-950">New Social Promo Post</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-xl text-brand-textSecondary hover:bg-lavender-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-brand-textPrimary mb-1">Campaign Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Sourdough Pizza Masterclass"
                  className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-brand-textPrimary mb-1">Caption & Hashtags</label>
                <textarea
                  rows="3"
                  value={formData.caption}
                  onChange={(e) => setFormData({ ...formData, caption: e.target.value })}
                  placeholder="Caption for foodies..."
                  className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-brand-textPrimary mb-1">Image URL</label>
                <input
                  type="text"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className="w-full px-3.5 py-2 bg-lavender-50 border border-lavender-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-lavender-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl text-brand-textSecondary hover:bg-lavender-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-burgundy-800 text-white font-bold hover:bg-burgundy-900 shadow-sm"
                >
                  Schedule Post
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
