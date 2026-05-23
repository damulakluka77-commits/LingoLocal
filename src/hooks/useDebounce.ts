import { useEffect, useState } from 'react';

/**
 * Debounces a value with configurable delay
 * 
 * This hook delays updating the returned value until the input value
 * has stopped changing for the specified delay period. Useful for
 * optimizing expensive operations like API calls during rapid user input.
 * 
 * @param value - The value to debounce
 * @param delay - Delay in milliseconds (default: 400ms)
 * @returns Debounced value
 * 
 * @example
 * ```tsx
 * const [inputText, setInputText] = useState('');
 * const debouncedText = useDebounce(inputText, 400);
 * 
 * // debouncedText will only update 400ms after user stops typing
 * useEffect(() => {
 *   if (debouncedText) {
 *     fetchSearchResults(debouncedText);
 *   }
 * }, [debouncedText]);
 * ```
 */
export function useDebounce<T>(value: T, delay: number = 400): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Set up the timeout to update debounced value after delay
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Clean up the timeout if value changes or component unmounts
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
