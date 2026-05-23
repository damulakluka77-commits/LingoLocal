import { describe, it, expect } from 'vitest';
import { validateTranslationRequest } from './translation-validation';

describe('validateTranslationRequest', () => {
  describe('valid inputs', () => {
    it('should return valid for normal text with different languages', () => {
      const result = validateTranslationRequest('Hello world', 'en', 'es');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should return valid for text with special characters', () => {
      const result = validateTranslationRequest('Hello! How are you?', 'en', 'fr');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should return valid for text with numbers', () => {
      const result = validateTranslationRequest('I have 5 apples', 'en', 'de');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should return valid for multiline text', () => {
      const result = validateTranslationRequest('Line 1\nLine 2\nLine 3', 'en', 'es');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should return valid for text with leading/trailing spaces but non-empty content', () => {
      const result = validateTranslationRequest('  Hello  ', 'en', 'es');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });
  });

  describe('empty text validation', () => {
    it('should return invalid with empty_text reason for empty string', () => {
      const result = validateTranslationRequest('', 'en', 'es');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('empty_text');
    });
  });

  describe('whitespace-only validation', () => {
    it('should return invalid with whitespace_only reason for single space', () => {
      const result = validateTranslationRequest(' ', 'en', 'es');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('whitespace_only');
    });

    it('should return invalid with whitespace_only reason for multiple spaces', () => {
      const result = validateTranslationRequest('     ', 'en', 'es');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('whitespace_only');
    });

    it('should return invalid with whitespace_only reason for tabs', () => {
      const result = validateTranslationRequest('\t\t\t', 'en', 'es');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('whitespace_only');
    });

    it('should return invalid with whitespace_only reason for newlines', () => {
      const result = validateTranslationRequest('\n\n\n', 'en', 'es');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('whitespace_only');
    });

    it('should return invalid with whitespace_only reason for mixed whitespace', () => {
      const result = validateTranslationRequest(' \t\n\r ', 'en', 'es');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('whitespace_only');
    });
  });

  describe('same language validation', () => {
    it('should return invalid with same_language reason when languages match', () => {
      const result = validateTranslationRequest('Hello', 'en', 'en');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('same_language');
    });

    it('should return invalid with same_language reason for Spanish', () => {
      const result = validateTranslationRequest('Hola', 'es', 'es');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('same_language');
    });

    it('should return invalid with same_language reason for French', () => {
      const result = validateTranslationRequest('Bonjour', 'fr', 'fr');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('same_language');
    });
  });

  describe('validation priority', () => {
    it('should check empty text before same language', () => {
      const result = validateTranslationRequest('', 'en', 'en');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('empty_text');
    });

    it('should check whitespace before same language', () => {
      const result = validateTranslationRequest('   ', 'en', 'en');
      
      expect(result.isValid).toBe(false);
      expect(result.reason).toBe('whitespace_only');
    });
  });

  describe('edge cases', () => {
    it('should handle single character text', () => {
      const result = validateTranslationRequest('a', 'en', 'es');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should handle very long text', () => {
      const longText = 'a'.repeat(5000);
      const result = validateTranslationRequest(longText, 'en', 'es');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should handle emoji text', () => {
      const result = validateTranslationRequest('😀 👍', 'en', 'es');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should handle text with only punctuation', () => {
      const result = validateTranslationRequest('!!!', 'en', 'es');
      
      expect(result.isValid).toBe(true);
      expect(result.reason).toBeUndefined();
    });
  });
});
