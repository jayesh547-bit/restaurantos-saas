import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-gradient-to-r from-burgundy-900 to-burgundy-800 hover:from-burgundy-950 hover:to-burgundy-900 text-white shadow-soft active:scale-[0.98]',
  magenta: 'bg-gradient-to-r from-burgundy-900 to-magenta-600 hover:from-burgundy-950 hover:to-magenta-700 text-white shadow-glow active:scale-[0.98]',
  secondary: 'bg-lavender-100 hover:bg-lavender-200 text-burgundy-900 border border-lavender-200 active:scale-[0.98]',
  outline: 'bg-white hover:bg-lavender-50 text-brand-textPrimary border border-lavender-300 shadow-sm active:scale-[0.98]',
  ghost: 'bg-transparent hover:bg-lavender-100 text-brand-textSecondary hover:text-burgundy-900',
  danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm active:scale-[0.98]',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-xl font-semibold',
  md: 'px-4 py-2.5 text-xs sm:text-sm rounded-2xl font-bold',
  lg: 'px-6 py-3.5 text-sm sm:text-base rounded-2xl font-extrabold',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  type = 'button',
  onClick,
  ...props
}) => {
  const variantClass = VARIANTS[variant] || VARIANTS.primary;
  const sizeClass = SIZES[size] || SIZES.md;
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center transition-all duration-200 select-none ${variantClass} ${sizeClass} ${
        isDisabled ? 'opacity-55 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
      } ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin text-current" />
      ) : LeftIcon ? (
        <LeftIcon className="w-4 h-4 mr-2 shrink-0" />
      ) : null}

      <span>{children}</span>

      {!isLoading && RightIcon && (
        <RightIcon className="w-4 h-4 ml-2 shrink-0" />
      )}
    </button>
  );
};
