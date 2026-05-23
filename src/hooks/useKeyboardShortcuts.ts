/**
 * useKeyboardShortcuts Hook
 * 
 * Provides keyboard shortcut functionality for the chat interface.
 * Implements common shortcuts for navigation and actions.
 * 
 * Shortcuts:
 * - Ctrl+/ (or Cmd+/ on Mac): Focus input textarea
 * - Escape: Close modals, clear focus
 * - Tab: Navigate through interactive elements in logical order
 * 
 * Requirements: 5.5 (keyboard navigation and focus management)
 */

import { useEffect, useCallback } from 'react';

interface KeyboardShortcutOptions {
  /**
   * Enable Ctrl+/ (Cmd+/) to focus input textarea
   */
  enableFocusInput?: boolean;
  
  /**
   * Enable Escape to clear focus or close modals
   */
  enableEscape?: boolean;
  
  /**
   * Custom handler for Escape key
   */
  onEscape?: () => void;
}

/**
 * Hook to manage keyboard shortcuts for the chat interface
 */
export function useKeyboardShortcuts(options: KeyboardShortcutOptions = {}) {
  const {
    enableFocusInput = true,
    enableEscape = true,
    onEscape,
  } = options;

  /**
   * Focus the input textarea
   */
  const focusInput = useCallback(() => {
    const textarea = document.getElementById('translation-input') as HTMLTextAreaElement;
    if (textarea) {
      textarea.focus();
      // Move cursor to end of text
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    }
  }, []);

  /**
   * Handle keyboard shortcuts
   */
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ctrl+/ or Cmd+/ - Focus input textarea
      if (enableFocusInput && (event.ctrlKey || event.metaKey) && event.key === '/') {
        event.preventDefault();
        focusInput();
        return;
      }

      // Escape - Close modals or clear focus
      if (enableEscape && event.key === 'Escape') {
        // If custom handler provided, use it
        if (onEscape) {
          onEscape();
          return;
        }

        // Default behavior: blur active element if not in a modal
        const activeElement = document.activeElement as HTMLElement;
        if (activeElement && activeElement !== document.body) {
          // Check if we're in a modal (Radix Dialog handles Escape automatically)
          const isInModal = activeElement.closest('[role="dialog"]');
          if (!isInModal) {
            activeElement.blur();
          }
        }
      }
    },
    [enableFocusInput, enableEscape, onEscape, focusInput]
  );

  /**
   * Register keyboard event listeners
   */
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return {
    focusInput,
  };
}
