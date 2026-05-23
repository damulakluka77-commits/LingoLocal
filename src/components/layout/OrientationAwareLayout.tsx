import { ReactNode } from 'react';
import { useOrientation } from '@/hooks/useOrientation';
import { cn } from '@/lib/utils';

interface OrientationAwareLayoutProps {
  children: ReactNode;
  className?: string;
  portraitClassName?: string;
  landscapeClassName?: string;
}

/**
 * OrientationAwareLayout adapts its layout based on device orientation
 * Applies different styles for portrait vs landscape modes
 */
export const OrientationAwareLayout = ({
  children,
  className,
  portraitClassName,
  landscapeClassName,
}: OrientationAwareLayoutProps) => {
  const { isPortrait, isLandscape } = useOrientation();

  return (
    <div
      className={cn(
        'transition-all duration-300',
        className,
        isPortrait && portraitClassName,
        isLandscape && landscapeClassName
      )}
      data-orientation={isPortrait ? 'portrait' : 'landscape'}
    >
      {children}
    </div>
  );
};
