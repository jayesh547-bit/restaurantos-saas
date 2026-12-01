import React, { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

export const Input = forwardRef(({
  label,
  error,
  helperText,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  rightElement = null,
  id,
  name,
  type = 'text',
  placeholder = '',
  disabled = false,
  required = false,
  className = '',
  wrapperClassName = '',
  ...props
}, ref) => {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  const hasRightContent = Boolean(RightIcon || rightElement);

  return (
    <div className={`space-y-1.5 text-left ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-bold text-brand-textPrimary tracking-wide"
        >
          {label} {required && <span className="text-magenta-600">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        {LeftIcon && (
          <div className="absolute left-3.5 pointer-events-none text-brand-textSecondary/80">
            <LeftIcon className="w-4 h-4" />
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          name={name || inputId}
          type={type}
          disabled={disabled}
          placeholder={placeholder}
          required={required}
          className={`w-full py-2.5 bg-lavender-50 border rounded-2xl text-xs sm:text-sm text-brand-textPrimary placeholder:text-brand-textSecondary/60 transition-all duration-200 focus:outline-none focus:bg-white ${
            LeftIcon ? 'pl-10' : 'pl-4'
          } ${hasRightContent ? 'pr-10' : 'pr-4'} ${
            error
              ? 'border-rose-400 focus:ring-2 focus:ring-rose-400/30 bg-rose-50/20'
              : 'border-lavender-200 focus:border-magenta-500 focus:ring-2 focus:ring-magenta-500/20'
          } ${disabled ? 'opacity-60 cursor-not-allowed bg-gray-100' : ''} ${className}`}
          {...props}
        />

        {rightElement ? (
          <div className="absolute right-3">{rightElement}</div>
        ) : RightIcon ? (
          <div className="absolute right-3.5 text-brand-textSecondary/80 pointer-events-none">
            <RightIcon className="w-4 h-4" />
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="flex items-center space-x-1 text-xs text-rose-600 font-medium mt-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-[11px] text-brand-textSecondary/80 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
