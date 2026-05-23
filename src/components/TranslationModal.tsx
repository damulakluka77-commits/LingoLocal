/**
 * TranslationModal Component
 * 
 * Displays translation results in a centered modal overlay with loading state support.
 * 
 * Features:
 * - Controlled modal with open/close state
 * - Loading skeleton while waiting for translation API response
 * - Composes existing TranslationCard component
 * - Backdrop click and close button dismissal
 * - Fixed dimensions to prevent layout shift during loading-to-content transition
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.4
 */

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
import { X, AlertCircle, RefreshCw } from 'lucide-react';
import { TranslationCard } from '@/components/TranslationCard';
import { Button } from '@/components/ui/button';
import type {
  Translation,
  CulturalContextCard,
  SensitivityAlert,
} from '@/services/api-client.service';

interface TranslationModalProps {
  open: boolean;
  onClose: () => void;
  isLoading: boolean;
  translation: Translation | null;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  error?: Error | null;
  onRetry?: () => void;
  onCardExpand?: (cardId: string) => void;
  onAlertAcknowledge?: (alertId: string) => void;
  onFavoriteToggle?: (translationId: string, isFavorite: boolean) => void;
  isFavorite?: boolean;
  userId?: string;
}

export const TranslationModal: React.FC<TranslationModalProps> = ({
  open,
  onClose,
  isLoading,
  translation,
  culturalCards,
  sensitivityAlerts,
  error,
  onRetry,
  onCardExpand,
  onAlertAcknowledge,
  onFavoriteToggle,
  isFavorite,
  userId,
}) => {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogPortal>
        <DialogOverlay className="bg-black/40" />
        <DialogContent 
          className="max-w-2xl min-h-[400px] max-h-[80vh] overflow-y-auto"
          showCloseButton={false}
        >
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <img src="/lingo.png" alt="LingoLocal" className="h-6 w-6" />
              <DialogTitle>Translation Results</DialogTitle>
            </div>
            <DialogDescription>
              {isLoading 
                ? 'Processing your translation request' 
                : error 
                ? 'Translation request failed' 
                : 'Your translation is ready'}
            </DialogDescription>
          </DialogHeader>
          
          <DialogClose 
            className="ring-offset-background focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none"
            aria-label="Close translation results"
          >
            <X className="size-4" />
          </DialogClose>
          
          {isLoading ? (
            <LoadingSkeleton />
          ) : error ? (
            <ErrorDisplay error={error} onRetry={onRetry} />
          ) : translation ? (
            <TranslationCard
              translation={translation}
              culturalCards={culturalCards}
              sensitivityAlerts={sensitivityAlerts}
              onCardExpand={onCardExpand}
              onAlertAcknowledge={onAlertAcknowledge}
              onFavoriteToggle={onFavoriteToggle}
              isFavorite={isFavorite}
              userId={userId}
            />
          ) : null}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
};

/**
 * ErrorDisplay Component
 * 
 * Displays error message when translation API fails.
 * Provides retry button and keeps close button functional.
 * 
 * Requirements: 2.1, 3.1
 */
interface ErrorDisplayProps {
  error: Error;
  onRetry?: () => void;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onRetry }) => {
  return (
    <div 
      className="min-h-[400px] flex flex-col items-center justify-center space-y-6 p-8"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="rounded-full bg-destructive/10 p-4" aria-hidden="true">
          <AlertCircle className="h-12 w-12 text-destructive" />
        </div>
        
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-foreground">
            Translation Failed
          </h3>
          <p className="text-sm text-muted-foreground max-w-md">
            {error.message || 'An error occurred while processing your translation. Please try again.'}
          </p>
        </div>
      </div>
      
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="default"
          size="lg"
          className="gap-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Retry translation request"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry Translation
        </Button>
      )}
      
      <p className="text-xs text-muted-foreground">
        You can close this dialog and try again with different text or language settings.
      </p>
    </div>
  );
};

/**
 * LoadingSkeleton Component
 * 
 * Displays animated loading state while waiting for translation API response.
 * Matches approximate dimensions of TranslationCard to prevent layout shift.
 * 
 * Requirements: 2.1, 2.2, 2.3
 */
const LoadingSkeleton: React.FC = () => {
  return (
    <div 
      className="min-h-[400px] space-y-4 animate-pulse" 
      role="status" 
      aria-live="polite"
      aria-label="Loading translation"
    >
      <div className="text-center py-8">
        <p className="text-muted-foreground">Getting your translation...</p>
      </div>
      
      {/* Original text skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
        <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded" />
      </div>
      
      {/* Translated text skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
        <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded" />
      </div>
      
      {/* Cultural cards skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
        <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded" />
        <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded" />
      </div>
      
      {/* Metadata skeleton */}
      <div className="flex justify-between pt-2 border-t">
        <div className="h-3 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
        <div className="h-3 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
      </div>
    </div>
  );
};
