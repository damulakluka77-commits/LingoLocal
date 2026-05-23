/**
 * PII Consent Dialog Component
 * 
 * Displays a dialog to request user consent when PII is detected in translations.
 * Shows the types of PII detected and allows user to grant or deny consent.
 * 
 * Requirements: 12.3
 */

import { FC } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AlertTriangle } from 'lucide-react';

export interface PIIConsentDialogProps {
  open: boolean;
  piiTypes: string[];
  onConsent: () => void;
  onDeny: () => void;
}

/**
 * Format PII type for display
 */
const formatPIIType = (type: string): string => {
  const typeMap: Record<string, string> = {
    EMAIL: 'Email addresses',
    PHONE: 'Phone numbers',
    NAME: 'Names',
    ADDRESS: 'Addresses',
    CREDIT_CARD: 'Credit card numbers',
    SSN: 'Social security numbers',
    IP_ADDRESS: 'IP addresses',
  };
  return typeMap[type] || type;
};

/**
 * PII Consent Dialog
 * 
 * Prompts user for consent when personally identifiable information is detected
 */
export const PIIConsentDialog: FC<PIIConsentDialogProps> = ({
  open,
  piiTypes,
  onConsent,
  onDeny,
}) => {
  // Get unique PII types
  const uniqueTypes = Array.from(new Set(piiTypes));

  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-2">
            <img src="/lingo.png" alt="LingoLocal" className="h-5 w-5" />
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <AlertDialogTitle>Personal Information Detected</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="space-y-3">
            <p>
              We detected the following types of personal information in your translation:
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm">
              {uniqueTypes.map((type) => (
                <li key={type}>{formatPIIType(type)}</li>
              ))}
            </ul>
            <p className="text-sm">
              For your privacy, we need your consent to store this translation with personal
              information. If you don't consent, we'll store a redacted version with
              placeholders instead.
            </p>
            <p className="text-xs text-muted-foreground">
              All stored translations are automatically deleted after 90 days.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onDeny}>
            Don't Store Personal Info
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConsent}>
            Allow Storage
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
