/**
 * Request Fingerprinting Utility
 * 
 * Generates unique, deterministic fingerprints for translation requests
 * to enable efficient deduplication via TanStack Query.
 * 
 * The fingerprint considers:
 * - Text content (normalized)
 * - Source language
 * - Target language
 * - PII consent flag
 * 
 * Requirements: 10.7 - Request deduplication
 */

/**
 * Normalize text for consistent fingerprinting
 * - Trims whitespace
 * - Converts to lowercase for case-insensitive matching
 * - Normalizes Unicode characters
 * - Collapses multiple spaces into single space
 */
export function normalizeText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFC') // Normalize Unicode to composed form
    .replace(/\s+/g, ' '); // Collapse multiple spaces
}

/**
 * Generate a fingerprint for a translation request
 * 
 * @param text - The text to translate
 * @param sourceLanguage - Source language code
 * @param targetLanguage - Target language code
 * @param piiConsent - Whether user has consented to PII storage
 * @returns Array of fingerprint components for use as TanStack Query key
 * 
 * @example
 * ```typescript
 * const fingerprint = generateRequestFingerprint(
 *   'Hello world',
 *   'en',
 *   'es',
 *   false
 * );
 * // Returns: ['translation', 'hello world', 'en', 'es', false]
 * ```
 */
export function generateRequestFingerprint(
  text: string,
  sourceLanguage: string,
  targetLanguage: string,
  piiConsent: boolean = false
): readonly [string, string, string, string, boolean] {
  const normalizedText = normalizeText(text);
  const normalizedSource = sourceLanguage.toLowerCase().trim();
  const normalizedTarget = targetLanguage.toLowerCase().trim();

  return ['translation', normalizedText, normalizedSource, normalizedTarget, piiConsent] as const;
}

/**
 * Check if two translation requests are equivalent
 * (would produce the same fingerprint)
 * 
 * @param req1 - First request parameters
 * @param req2 - Second request parameters
 * @returns true if requests are equivalent
 */
export function areRequestsEquivalent(
  req1: {
    text: string;
    sourceLanguage: string;
    targetLanguage: string;
    piiConsent?: boolean;
  },
  req2: {
    text: string;
    sourceLanguage: string;
    targetLanguage: string;
    piiConsent?: boolean;
  }
): boolean {
  const fp1 = generateRequestFingerprint(
    req1.text,
    req1.sourceLanguage,
    req1.targetLanguage,
    req1.piiConsent ?? false
  );
  const fp2 = generateRequestFingerprint(
    req2.text,
    req2.sourceLanguage,
    req2.targetLanguage,
    req2.piiConsent ?? false
  );

  return (
    fp1[0] === fp2[0] &&
    fp1[1] === fp2[1] &&
    fp1[2] === fp2[2] &&
    fp1[3] === fp2[3] &&
    fp1[4] === fp2[4]
  );
}
