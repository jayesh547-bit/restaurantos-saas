import React, { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { CustomerOrderingApp } from './CustomerOrderingApp';
import { ToastContainer } from '../../components/common/ToastContainer';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useRestaurant } from '../../context/RestaurantContext';

export const CustomerOrderPage = () => {
  const { restaurantSlug } = useParams();
  const [searchParams] = useSearchParams();
  const tableParam = searchParams.get('table');

  const { loadStorefrontBySlug, storefrontLoading, storefrontError } = useRestaurant();

  useEffect(() => {
    loadStorefrontBySlug(restaurantSlug || 'aura-dining');
  }, [restaurantSlug, loadStorefrontBySlug]);

  if (storefrontLoading) {
    return (
      <div className="min-h-screen bg-lavender-50 flex items-center justify-center p-6">
        <LoadingSpinner size="md" text="Loading Restaurant Menu..." />
      </div>
    );
  }

  if (storefrontError) {
    return (
      <div className="min-h-screen bg-lavender-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-lavender-200 shadow-elevated text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-black text-burgundy-950">Storefront Unavailable</h2>
          <p className="text-xs sm:text-sm text-brand-textSecondary">{storefrontError}</p>
          <button
            type="button"
            onClick={() => loadStorefrontBySlug(restaurantSlug || 'aura-dining')}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-2xl bg-burgundy-800 hover:bg-burgundy-900 text-white text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-lavender-50">
      <CustomerOrderingApp
        restaurantSlug={restaurantSlug}
        initialTableNumber={tableParam}
      />
      <ToastContainer />
    </div>
  );
};
