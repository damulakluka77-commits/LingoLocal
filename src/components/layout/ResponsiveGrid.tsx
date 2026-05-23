import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ResponsiveGridProps {
  children: ReactNode;
  className?: string;
  columns?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
}

/**
 * ResponsiveGrid provides a mobile-first grid layout
 * with configurable columns for different breakpoints
 */
export const ResponsiveGrid = ({ 
  children, 
  className,
  columns = { mobile: 1, tablet: 2, desktop: 3 }
}: ResponsiveGridProps) => {
  // Map column numbers to Tailwind classes (Tailwind JIT requires complete class names)
  const getGridColsClass = (cols: number, prefix = '') => {
    const colMap: Record<number, string> = {
      1: `${prefix}grid-cols-1`,
      2: `${prefix}grid-cols-2`,
      3: `${prefix}grid-cols-3`,
      4: `${prefix}grid-cols-4`,
      5: `${prefix}grid-cols-5`,
      6: `${prefix}grid-cols-6`,
    };
    return colMap[cols] || `${prefix}grid-cols-1`;
  };

  return (
    <div
      className={cn(
        'grid gap-4 md:gap-6 lg:gap-8',
        getGridColsClass(columns.mobile),
        columns.tablet && getGridColsClass(columns.tablet, 'md:'),
        columns.desktop && getGridColsClass(columns.desktop, 'lg:'),
        className
      )}
    >
      {children}
    </div>
  );
};
