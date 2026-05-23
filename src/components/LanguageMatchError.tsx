/**
 * LanguageMatchError Component
 * 
 * Displays an error when source and target languages are identical.
 * Prevents API call and provides clear error message.
 * 
 * Features:
 * - Uses Alert component for consistent styling
 * - Clear error message: "Source and target languages must be different"
 * - Applies color palette consistently
 * - Proper ARIA attributes for accessibility
 * 
 * Requirements: 3.5
 * Validates: Requirement 3.5 (language selector validation)
 */

import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { cn } from '@/lib/utils';

interface LanguageMatchErrorProps {
  className?: string;
}

export const LanguageMatchError: React.FC<LanguageMatchErrorProps> = ({ className }) => {
  return (
    <div className={cn('flex items-center justify-center p-4', className)} role="alert" aria-live="assertive">
      <Alert variant="warning" className="max-w-md">
        <AlertCircle className="h-4 w-4" aria-hidden="true" />
        <AlertTitle id="language-match-error-title">Same Language Selected</AlertTitle>
        <AlertDescription id="language-match-error-description">
          Source and target languages must be different
        </AlertDescription>
      </Alert>
    </div>
  );
};
