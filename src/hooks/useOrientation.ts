import { useState, useEffect } from 'react';

export type Orientation = 'portrait' | 'landscape';

interface UseOrientationResult {
  orientation: Orientation;
  isPortrait: boolean;
  isLandscape: boolean;
  angle: number;
}

/**
 * useOrientation hook detects and tracks device orientation changes
 * Supports both screen.orientation API and legacy orientationchange events
 */
export const useOrientation = (): UseOrientationResult => {
  const getOrientation = (): Orientation => {
    if (typeof window === 'undefined') return 'portrait';
    
    // Modern API
    if (window.screen?.orientation?.type) {
      return window.screen.orientation.type.includes('portrait') 
        ? 'portrait' 
        : 'landscape';
    }
    
    // Fallback to window dimensions
    return window.innerHeight >= window.innerWidth ? 'portrait' : 'landscape';
  };

  const getAngle = (): number => {
    if (typeof window === 'undefined') return 0;
    
    // Modern API
    if (window.screen?.orientation?.angle !== undefined) {
      return window.screen.orientation.angle;
    }
    
    // Legacy API
    if (window.orientation !== undefined) {
      return window.orientation as number;
    }
    
    return 0;
  };

  const [orientation, setOrientation] = useState<Orientation>(getOrientation());
  const [angle, setAngle] = useState<number>(getAngle());

  useEffect(() => {
    const handleOrientationChange = () => {
      setOrientation(getOrientation());
      setAngle(getAngle());
    };

    // Modern API
    if (window.screen?.orientation) {
      window.screen.orientation.addEventListener('change', handleOrientationChange);
    }
    
    // Legacy API fallback
    window.addEventListener('orientationchange', handleOrientationChange);
    
    // Also listen to resize as a fallback
    window.addEventListener('resize', handleOrientationChange);

    return () => {
      if (window.screen?.orientation) {
        window.screen.orientation.removeEventListener('change', handleOrientationChange);
      }
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('resize', handleOrientationChange);
    };
  }, []);

  return {
    orientation,
    isPortrait: orientation === 'portrait',
    isLandscape: orientation === 'landscape',
    angle,
  };
};
