import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ size = 'md', text = 'Loading RestaurantOS...' }) => {
  const sizeMap = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-burgundy-900 to-magenta-600 flex items-center justify-center text-white shadow-soft">
        <Loader2 className={`${sizeMap[size] || sizeMap.md} animate-spin text-magenta-200`} />
      </div>
      {text && (
        <p className="text-xs font-semibold text-brand-textSecondary tracking-wide animate-pulse">
          {text}
        </p>
      )}
    </div>
  );
};

export const Skeleton = ({ className = '', rounded = 'rounded-2xl' }) => {
  return (
    <div
      className={`bg-lavender-200/60 animate-pulse ${rounded} ${className}`}
    />
  );
};
