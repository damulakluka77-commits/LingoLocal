/**
 * ErrorDisplay Component
 * 
 * Displays error message when translation API fails.
 * Provides retry button for user-initiated recovery.
 * 
 * Features:
 * - Centered error message with icon
 * - Retry button with RefreshCw icon
 * - Proper ARIA attributes for accessibility
 * - Consistent styling with other state components
 * 
 * ARIA Attributes:
 * - role="alert": Indicates this is an error that needs immediate attention
 * - aria-live="assertive": Announces error immediately to screen readers
 * 
 * Requirements: 7.1, 7.2, 9.4
 */

import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ErrorDisplayProps {
  error: Error | null;
  onRetry: () => void;
  className?: string;
}

/**
 * Determines user-friendly error message based on error type
 * Handles network, rate limit, and server errors as specified in design
 */
const getErrorMessage = (error: Error | null): string => {
  if (!error) {
    return 'An error occurred while processing your translation. Please try again.';
  }

  const errorMessage = error.message.toLowerCase();

  // Network error detection
  if (
    errorMessage.includes('network') ||
    errorMessage.includes('fetch') ||
    errorMessage.includes('connection') ||
    errorMessage.includes('offline')
  ) {
    return 'Unable to connect. Please check your internet connection.';
  }

  // Rate limit error detection
  if (
    errorMessage.includes('rate limit') ||
    errorMessage.includes('too many requests') ||
    errorMessage.includes('429')
  ) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  // Server error detection
  if (
    errorMessage.includes('server') ||
    errorMessage.includes('500') ||
    errorMessage.includes('503') ||
    errorMessage.includes('unavailable')
  ) {
    return 'Translation service unavailable. Please try again later.';
  }

  // Default fallback message
  return error.message || 'An error occurred while processing your translation. Please try again.';
};

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ 
  error, 
  onRetry,
  className 
}) => {
  const errorMessage = getErrorMessage(error);

  return (
    <Card className={cn('h-full', className)}>
      <CardContent 
        className="h-full flex flex-col items-center justify-center space-y-6 p-8"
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
              {errorMessage}
            </p>
          </div>
        </div>
        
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
      </CardContent>
    </Card>
  );
};
