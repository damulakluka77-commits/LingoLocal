/**
 * Translation validation utilities
 * 
 * This module provides validation functions for translation requests
 * to ensure data quality and prevent unnecessary API calls.
 */

/**
 * Validation result for translation requests
 */
export interface TranslationValidation {
  /** Whether the translation request is valid */
  isValid: boolean;
  /** Reason for validation failure, if any */
  reason?: 'empty_text' | 'same_language' | 'whitespace_only';
}

/**
 * Validates a translation request before sending to the API
 * 
 * This function checks for common validation issues that would
 * result in invalid or unnecessary translation requests:
 * - Empty text
 * - Whitespace-only text
 * - Identical source and target languages
 * 
 * @param text - The text to translate
 * @param sourceLanguage - The source language code
 * @param targetLanguage - The target language code
 * @returns Validation result with isValid flag and optional reason
 * 
 * @example
 * ```typescript
 * const result = validateTranslationRequest('Hello', 'en', 'es');
 * if (result.isValid) {
 *   // Proceed with translation
 * } else {
 *   console.log(`Invalid: ${result.reason}`);
 * }
 * ```
 */
export function validateTranslationRequest(
  text: string,
  sourceLanguage: string,
  targetLanguage: string
): TranslationValidation {
  // Check for empty text first
  if (text.length === 0) {
    return { isValid: false, reason: 'empty_text' };
  }
  
  // Check for whitespace-only text
  if (text.trim().length === 0) {
    return { isValid: false, reason: 'whitespace_only' };
  }
  
  // Check for identical source and target languages
  if (sourceLanguage === targetLanguage) {
    return { isValid: false, reason: 'same_language' };
  }
  
  // All validations passed
  return { isValid: true };
}
