import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ResponsiveStackProps {
  children: ReactNode;
  className?: string;
  direction?: 'vertical' | 'horizontal' | 'responsive';
  spacing?: 'sm' | 'md' | 'lg';
}

/**
 * ResponsiveStack provides flexible stacking layouts
 * that adapt based on screen size
 */
export const ResponsiveStack = ({ 
  children, 
  className,
  direction = 'vertical',
  spacing = 'md'
}: ResponsiveStackProps) => {
  const spacingClasses = {
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6'
  };

  const directionClasses = {
    vertical: 'flex-col',
    horizontal: 'flex-row',
    responsive: 'flex-col md:flex-row'
  };

  return (
    <div
      className={cn(
        'flex',
        directionClasses[direction],
        spacingClasses[spacing],
        className
      )}
    >
      {children}
    </div>
  );
};
