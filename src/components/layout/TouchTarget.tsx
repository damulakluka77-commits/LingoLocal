import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface TouchTargetProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'icon' | 'text';
}

/**
 * TouchTarget ensures minimum 44px touch targets on mobile devices
 * as per WCAG 2.1 Level AAA guidelines
 */
export const TouchTarget = forwardRef<HTMLButtonElement, TouchTargetProps>(
  ({ children, className, variant = 'default', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          // Minimum 44px touch target on mobile
          'min-h-[44px] min-w-[44px]',
          // Larger targets on desktop for better UX
          'md:min-h-[40px] md:min-w-[40px]',
          // Flexbox for centering content
          'inline-flex items-center justify-center',
          // Base styling
          'rounded-md transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'disabled:pointer-events-none disabled:opacity-50',
          // Variant-specific styles
          {
            'px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90': variant === 'default',
            'p-2': variant === 'icon',
            'px-2 py-1 hover:bg-accent hover:text-accent-foreground': variant === 'text',
          },
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

TouchTarget.displayName = 'TouchTarget';
