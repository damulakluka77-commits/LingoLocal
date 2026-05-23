/**
 * TranslationDetailsModal Component
 * 
 * Displays complete translation details in a modal overlay.
 * 
 * Features:
 * - Modal overlay with backdrop (fixed positioning, z-50)
 * - Complete translation details display
 * - Close button with X icon
 * - Escape key handler for closing
 * - Focus trap to keep focus within modal
 * - Focus management to return focus to triggering element
 * - ARIA attributes for accessibility
 * 
 * Requirements: 10.1, 10.4, 10.5, 10.6
 */

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { Translation } from '../services/api-client.service';
import { useDateFormatter } from '../hooks/useDateFormatter';

interface TranslationDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  translation: Translation | null;
}

export function TranslationDetailsModal({ 
  isOpen, 
  onClose, 
  translation 
}: TranslationDetailsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const { formatDateTime, formatTime } = useDateFormatter();

  // Focus management and keyboard handling
  useEffect(() => {
    if (!isOpen) return;

    // Store the element that triggered the modal
    previousActiveElementRef.current = document.activeElement as HTMLElement;

    // Focus the close button when modal opens
    closeButtonRef.current?.focus();

    // Handle Escape key
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    // Focus trap implementation
    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      const modal = modalRef.current;
      if (!modal) return;

      const focusableElements = modal.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.addEventListener('keydown', handleTab);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('keydown', handleTab);

      // Return focus to triggering element when modal closes
      if (previousActiveElementRef.current) {
        previousActiveElementRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  // Don't render if not open or no translation
  if (!isOpen || !translation) return null;

  // Format timestamp using the hook
  const formattedDate = formatDateTime(translation.timestamp);
  const formattedTime = formatTime(translation.timestamp);

  // Format confidence score
  const confidencePercentage = (translation.confidence * 100).toFixed(1);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4`}
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className={`
          w-full max-w-2xl rounded-lg p-8
          flex flex-col gap-4
        `}
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, black, 1px, white 1px, white)',
          backgroundSize: '100% 30px',
          backgroundColor: 'white'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <div className={`w-full flex justify-end items-center`}>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            className={`text-black transition-colors cursor-pointer`}
            aria-label="Close modal"
          >
            <X size={20} strokeWidth={1}/>
          </button>
        </div>

        {/* Modal content */}
        <div className={`space-y-4`}>
          {/* Source text */}
          <div className={`w-full flex flex-col items-end justify-center gap-1`}>
            <div className={`max-w-1/2 w-1/4 bg-zinc-200/50 rounded-tl-xl rounded-tr-xl rounded-bl-xl py-1 px-3 overflow-hidden`}>
              <span className={`text-xs`}>
                {translation.sourceLanguage === 'en' && 'English'}
                {translation.sourceLanguage === 'ha' && 'Hausa'}
                {translation.sourceLanguage === 'yo' && 'Yoruba'}
                {translation.sourceLanguage === 'ig' && 'Igbo'}
              </span>
              <p className={`text-sm tracking-widest font-mono wrap-break-word overflow-wrap-anywhere`}>{translation.originalText}</p>
            </div>
            <span className={`text-xs mr-1`}>{formattedTime}</span>
          </div>

          {/* Translated text */}
          <div className={`w-full flex flex-col items-start justify-center gap-1`}>
            <div className={`max-w-1/2 w-1/4 bg-zinc-200/50 rounded-tl-xl rounded-tr-xl rounded-bl-xl py-1 px-3 overflow-hidden`}>
              <span className={`text-xs`}>
                {translation.targetLanguage === 'en' && 'English'}
                {translation.targetLanguage === 'ha' && 'Hausa'}
                {translation.targetLanguage === 'yo' && 'Yoruba'}
                {translation.targetLanguage === 'ig' && 'Igbo'}
              </span>
              <p className={`text-sm tracking-widest font-mono wrap-break-word overflow-wrap-anywhere`}>{translation.translatedText}</p>
            </div>
            <span className={`text-xs ml-1`}>{formattedTime}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
