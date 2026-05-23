import { ReactNode } from 'react';
import { useBreakpoint } from '@/hooks/useBreakpoint';

interface MobileDesktopSwitchProps {
  mobile: ReactNode;
  desktop: ReactNode;
  breakpoint?: 'tablet' | 'desktop';
}

/**
 * MobileDesktopSwitch renders different components based on screen size
 * Useful for completely different layouts on mobile vs desktop
 */
export const MobileDesktopSwitch = ({ 
  mobile, 
  desktop,
  breakpoint = 'tablet'
}: MobileDesktopSwitchProps) => {
  const { isMobile, isTablet } = useBreakpoint();

  const shouldShowMobile = breakpoint === 'tablet' 
    ? isMobile 
    : isMobile || isTablet;

  return <>{shouldShowMobile ? mobile : desktop}</>;
};
