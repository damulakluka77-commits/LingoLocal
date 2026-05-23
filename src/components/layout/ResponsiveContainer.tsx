import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ResponsiveContainerProps {
  children: ReactNode;
  className?: string;
}

/**
 * ResponsiveContainer provides a mobile-first responsive wrapper
 * that adapts to screen sizes from 320px to 2560px
 */
export const ResponsiveContainer = ({ children, className }: ResponsiveContainerProps) => {
  return (
    <div
      className={cn(
        'w-full mx-auto',
        'px-4 sm:px-6 md:px-8 lg:px-12',
        'max-w-[320px] sm:max-w-[640px] md:max-w-[768px] lg:max-w-[1024px] xl:max-w-[1280px] 2xl:max-w-[1536px]',
        className
      )}
    >
      {children}
    </div>
  );
};
