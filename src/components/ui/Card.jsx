import React from 'react';

const CARD_VARIANTS = {
  default: 'bg-white border-lavender-200/90 shadow-sm',
  glass: 'glass-panel-refined shadow-glass',
  subtle: 'bg-lavender-50/70 border-lavender-200/80 shadow-none',
  burgundy: 'bg-gradient-to-tr from-burgundy-950 via-burgundy-900 to-magenta-900 text-white border-white/10 shadow-elevated',
};

export const Card = ({
  children,
  variant = 'default',
  hoverable = false,
  className = '',
  header,
  footer,
  padding = 'p-6',
  ...props
}) => {
  const variantClass = CARD_VARIANTS[variant] || CARD_VARIANTS.default;

  return (
    <div
      className={`rounded-3xl border transition-all duration-300 ${variantClass} ${
        hoverable ? 'hover:-translate-y-1 hover:shadow-elevated hover:border-magenta-200' : ''
      } ${className}`}
      {...props}
    >
      {header && (
        <div className="px-6 py-4 border-b border-lavender-100 flex items-center justify-between">
          {header}
        </div>
      )}

      <div className={padding}>{children}</div>

      {footer && (
        <div className="px-6 py-4 border-t border-lavender-100 bg-lavender-50/50 rounded-b-3xl">
          {footer}
        </div>
      )}
    </div>
  );
};
