/**
 * usePIIConsent Hook
 * 
 * Manages PII consent state and provides methods for handling PII detection.
 * When PII is detected in a translation, this hook manages the consent flow.
 * 
 * Requirements: 12.3
 */

import { useState, useCallback } from 'react';

export interface PIIConsentState {
  consentGiven: boolean;
  consentPending: boolean;
  piiDetected: boolean;
  piiTypes: string[];
}

export interface UsePIIConsentResult {
  consentState: PIIConsentState;
  requestConsent: (piiTypes: string[]) => void;
  grantConsent: () => void;
  denyConsent: () => void;
  resetConsent: () => void;
}

/**
 * Hook for managing PII consent
 * 
 * @returns PII consent state and control methods
 * 
 * @example
 * ```tsx
 * const { consentState, requestConsent, grantConsent, denyConsent } = usePIIConsent();
 * 
 * // When PII is detected
 * if (response.piiDetected) {
 *   requestConsent(response.piiMatches.map(m => m.type));
 * }
 * 
 * // User grants consent
 * <Button onClick={grantConsent}>Allow Storage</Button>
 * 
 * // User denies consent
 * <Button onClick={denyConsent}>Don't Store PII</Button>
 * ```
 */
export const usePIIConsent = (): UsePIIConsentResult => {
  const [consentState, setConsentState] = useState<PIIConsentState>({
    consentGiven: false,
    consentPending: false,
    piiDetected: false,
    piiTypes: [],
  });

  /**
   * Request consent from user when PII is detected
   */
  const requestConsent = useCallback((piiTypes: string[]) => {
    setConsentState({
      consentGiven: false,
      consentPending: true,
      piiDetected: true,
      piiTypes,
    });
  }, []);

  /**
   * User grants consent to store PII
   */
  const grantConsent = useCallback(() => {
    setConsentState(prev => ({
      ...prev,
      consentGiven: true,
      consentPending: false,
    }));
  }, []);

  /**
   * User denies consent to store PII
   */
  const denyConsent = useCallback(() => {
    setConsentState(prev => ({
      ...prev,
      consentGiven: false,
      consentPending: false,
    }));
  }, []);

  /**
   * Reset consent state (e.g., for new translation)
   */
  const resetConsent = useCallback(() => {
    setConsentState({
      consentGiven: false,
      consentPending: false,
      piiDetected: false,
      piiTypes: [],
    });
  }, []);

  return {
    consentState,
    requestConsent,
    grantConsent,
    denyConsent,
    resetConsent,
  };
};
