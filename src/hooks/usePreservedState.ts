import { useState, useEffect, useRef } from 'react';
import { useOrientation } from './useOrientation';

/**
 * usePreservedState hook maintains state across orientation changes
 * Ensures user input is not lost when device orientation changes
 * 
 * @param initialValue - Initial state value
 * @param key - Optional storage key for persistence across page reloads
 * @returns [state, setState] tuple similar to useState
 */
export function usePreservedState<T>(
  initialValue: T,
  key?: string
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const { orientation } = useOrientation();
  const previousOrientation = useRef(orientation);
  
  // Initialize state from sessionStorage if key provided
  const getInitialState = (): T => {
    if (key && typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem(`preserved_${key}`);
        if (stored) {
          return JSON.parse(stored) as T;
        }
      } catch (error) {
        console.warn('Failed to restore preserved state:', error);
      }
    }
    return initialValue;
  };

  const [state, setState] = useState<T>(getInitialState());

  // Persist state to sessionStorage when it changes
  useEffect(() => {
    if (key && typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(`preserved_${key}`, JSON.stringify(state));
      } catch (error) {
        console.warn('Failed to persist state:', error);
      }
    }
  }, [state, key]);

  // Track orientation changes to ensure state is preserved
  useEffect(() => {
    if (previousOrientation.current !== orientation) {
      // Orientation changed - state is automatically preserved via useState
      // This effect serves as a hook point for debugging or analytics
      previousOrientation.current = orientation;
    }
  }, [orientation]);

  return [state, setState];
}
