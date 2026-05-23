/**
 * useTypewriter Hook
 * 
 * Creates a typewriter effect for text animation
 * 
 * @param text - The full text to display
 * @param speed - Typing speed in milliseconds per character (default: 50)
 * @param delay - Initial delay before typing starts in milliseconds (default: 0)
 * @returns The current displayed text
 */

import { useState, useEffect } from 'react';

export const useTypewriter = (text: string, speed: number = 50, delay: number = 0) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    let index = 0;

    const startTyping = () => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
        timeout = setTimeout(startTyping, speed);
      }
    };

    // Start typing after initial delay
    timeout = setTimeout(startTyping, delay);

    return () => clearTimeout(timeout);
  }, [text, speed, delay]);

  return displayedText;
};
