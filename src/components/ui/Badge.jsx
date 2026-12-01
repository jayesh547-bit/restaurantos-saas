import React from 'react';

const BADGE_VARIANTS = {
  burgundy: 'bg-burgundy-50 text-burgundy-800 border-burgundy-200/80',
  magenta: 'bg-magenta-50 text-magenta-700 border-magenta-200/80',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  warning: 'bg-amber-50 text-amber-800 border-amber-200/80',
  danger: 'bg-rose-50 text-rose-700 border-rose-200/80',
  neutral: 'bg-lavender-100 text-brand-textSecondary border-lavender-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200/80',
};

export const Badge = ({
  children,
  variant = 'burgundy',
  pulse = false,
  className = '',
  size = 'md',
}) => {
  const variantClass = BADGE_VARIANTS[variant] || BADGE_VARIANTS.burgundy;
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center space-x-1.5 rounded-full font-bold border ${variantClass} ${sizeClass} ${className}`}
    >
      {pulse && (
        <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse shrink-0" />
      )}
      <span>{children}</span>
    </span>
  );
};
