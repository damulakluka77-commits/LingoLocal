/**
 * CulturalModal Component
 * 
 * Displays cultural context information in a centered modal overlay.
 * 
 * Features:
 * - Fixed positioning with centered transform
 * - Backdrop overlay with click-to-close
 * - ESC key to close
 * - Focus trap within modal (handled by Radix Dialog)
 * - Returns focus to InputPanel textarea on close
 * - Styled with dark navy color palette
 * 
 * Requirements: 5.1, 5.2, 5.4, 5.5
 */

import { useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogClose,
} from '@/components/ui/dialog';
import { X } from 'lucide-react';
import { CulturalContextCard } from '@/components/CulturalContextCard';
import { useToast } from '@/hooks/useToast';
import type { CulturalContextCard as CulturalContextCardType } from '@/services/api-client.service';

interface CulturalModalProps {
  open: boolean;
  onClose: () => void;
  culturalCards: CulturalContextCardType[];
}

export const CulturalModal: React.FC<CulturalModalProps> = ({
  open,
  onClose,
  culturalCards,
}) => {
  // Store reference to the element that triggered the modal
  const triggerElementRef = useRef<HTMLElement | null>(null);
  const { toast } = useToast();

  // Store the trigger element when modal opens
  useEffect(() => {
    if (open) {
      triggerElementRef.current = document.activeElement as HTMLElement;
      
      // Validate modal can open - log error and show toast if issues detected
      try {
        if (!culturalCards || culturalCards.length === 0) {
          const errorMsg = 'Cultural modal opened with no cultural cards';
          console.error(errorMsg);
          toast({
            title: 'Unable to display cultural context',
            description: 'No cultural information available for this translation.',
            variant: 'destructive',
          });
          // Close modal immediately if no cards
          onClose();
          return;
        }
      } catch (error) {
        const errorMsg = 'Failed to open cultural modal';
        console.error(errorMsg, error);
        toast({
          title: 'Error opening cultural context',
          description: 'Unable to display cultural information. Please try again.',
          variant: 'destructive',
        });
        // Attempt to close modal on error
        onClose();
      }
    }
  }, [open, culturalCards, onClose, toast]);

  // Handle modal close and return focus to InputPanel textarea
  // This handler ensures modal can ALWAYS be closed, even if errors occur
  const handleClose = () => {
    try {
      onClose();
    } catch (error) {
      // Log error but ensure modal closes regardless
      console.error('Error during modal close:', error);
      // Force close by calling onClose again
      try {
        onClose();
      } catch (finalError) {
        console.error('Critical: Failed to close modal:', finalError);
      }
    }
  };

  // Handle focus return after modal closes
  useEffect(() => {
    if (!open) {
      // Return focus to InputPanel textarea after modal closes
      // Use setTimeout to ensure modal is fully closed before focusing
      setTimeout(() => {
        try {
          const textarea = document.getElementById('translation-input') as HTMLTextAreaElement;
          if (textarea) {
            textarea.focus();
          }
        } catch (focusError) {
          // Log focus error but don't prevent modal from closing
          console.warn('Failed to return focus to textarea:', focusError);
        }
      }, 0);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogPortal>
        <DialogOverlay className="bg-black/60" aria-hidden="true" />
        <DialogContent 
          className="max-w-[800px] max-h-[80vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-lg shadow-lg"
          showCloseButton={false}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cultural-modal-title"
          aria-describedby="cultural-modal-description"
        >
          <DialogHeader>
            <DialogTitle id="cultural-modal-title" className="text-white">Cultural Context</DialogTitle>
            <DialogDescription id="cultural-modal-description" className="text-gray-300">
              {culturalCards && culturalCards.length === 1 
                ? 'Cultural insight for this translation' 
                : culturalCards && `${culturalCards.length} cultural insights for this translation`}
            </DialogDescription>
          </DialogHeader>
          
          <button
            className="ring-offset-background focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none text-white hover:text-gray-300"
            aria-label="Close cultural context modal"
            onClick={handleClose}
            type="button"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">Close</span>
          </button>
          
          <div className="space-y-6" role="list" aria-label="Cultural context cards" aria-describedby="cultural-cards-description">
            <span id="cultural-cards-description" className="sr-only">
              {culturalCards && culturalCards.length > 0 
                ? `${culturalCards.length} cultural insight${culturalCards.length > 1 ? 's' : ''} providing context about this translation`
                : 'No cultural insights available'}
            </span>
            {culturalCards && culturalCards.map((card, index) => (
              <div key={card.id} role="listitem" aria-label={`Cultural insight ${index + 1} of ${culturalCards.length}`}>
                <CulturalContextCard card={card} />
              </div>
            ))}
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
};
