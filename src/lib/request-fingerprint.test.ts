/**
 * Tests for Request Fingerprinting Utility
 * 
 * Validates that request fingerprinting correctly:
 * - Normalizes text for consistent deduplication
 * - Generates deterministic fingerprints
 * - Handles edge cases (whitespace, case, Unicode)
 * - Correctly identifies equivalent requests
 */

import { describe, it, expect } from 'vitest';
import {
  normalizeText,
  generateRequestFingerprint,
  areRequestsEquivalent,
} from './request-fingerprint';

describe('normalizeText', () => {
  it('trims leading and trailing whitespace', () => {
    expect(normalizeText('  hello world  ')).toBe('hello world');
    expect(normalizeText('\n\thello\t\n')).toBe('hello');
  });

  it('converts to lowercase', () => {
    expect(normalizeText('Hello World')).toBe('hello world');
    expect(normalizeText('HELLO WORLD')).toBe('hello world');
    expect(normalizeText('HeLLo WoRLd')).toBe('hello world');
  });

  it('collapses multiple spaces into single space', () => {
    expect(normalizeText('hello    world')).toBe('hello world');
    expect(normalizeText('hello\n\nworld')).toBe('hello world');
    expect(normalizeText('hello\t\tworld')).toBe('hello world');
  });

  it('normalizes Unicode characters', () => {
    // Composed vs decomposed Unicode
    const composed = 'café'; // é as single character
    const decomposed = 'café'; // e + combining accent
    expect(normalizeText(composed)).toBe(normalizeText(decomposed));
  });

  it('handles empty strings', () => {
    expect(normalizeText('')).toBe('');
    expect(normalizeText('   ')).toBe('');
  });

  it('handles special characters', () => {
    expect(normalizeText('Hello, World!')).toBe('hello, world!');
    expect(normalizeText('¿Hola?')).toBe('¿hola?');
  });
});

describe('generateRequestFingerprint', () => {
  it('generates consistent fingerprints for identical inputs', () => {
    const fp1 = generateRequestFingerprint('Hello world', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('Hello world', 'en', 'es', false);
    expect(fp1).toEqual(fp2);
  });

  it('generates same fingerprint for case variations', () => {
    const fp1 = generateRequestFingerprint('Hello World', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('hello world', 'en', 'es', false);
    const fp3 = generateRequestFingerprint('HELLO WORLD', 'en', 'es', false);
    expect(fp1).toEqual(fp2);
    expect(fp2).toEqual(fp3);
  });

  it('generates same fingerprint for whitespace variations', () => {
    const fp1 = generateRequestFingerprint('Hello world', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('  Hello   world  ', 'en', 'es', false);
    const fp3 = generateRequestFingerprint('Hello\n\nworld', 'en', 'es', false);
    expect(fp1).toEqual(fp2);
    expect(fp2).toEqual(fp3);
  });

  it('generates different fingerprints for different text', () => {
    const fp1 = generateRequestFingerprint('Hello world', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('Goodbye world', 'en', 'es', false);
    expect(fp1).not.toEqual(fp2);
  });

  it('generates different fingerprints for different source languages', () => {
    const fp1 = generateRequestFingerprint('Hello world', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('Hello world', 'fr', 'es', false);
    expect(fp1).not.toEqual(fp2);
  });

  it('generates different fingerprints for different target languages', () => {
    const fp1 = generateRequestFingerprint('Hello world', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('Hello world', 'en', 'fr', false);
    expect(fp1).not.toEqual(fp2);
  });

  it('generates different fingerprints for different PII consent', () => {
    const fp1 = generateRequestFingerprint('Hello world', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('Hello world', 'en', 'es', true);
    expect(fp1).not.toEqual(fp2);
  });

  it('normalizes language codes', () => {
    const fp1 = generateRequestFingerprint('Hello', 'EN', 'ES', false);
    const fp2 = generateRequestFingerprint('Hello', 'en', 'es', false);
    const fp3 = generateRequestFingerprint('Hello', '  en  ', '  es  ', false);
    expect(fp1).toEqual(fp2);
    expect(fp2).toEqual(fp3);
  });

  it('returns array with correct structure', () => {
    const fp = generateRequestFingerprint('Hello', 'en', 'es', false);
    expect(fp).toHaveLength(5);
    expect(fp[0]).toBe('translation');
    expect(fp[1]).toBe('hello');
    expect(fp[2]).toBe('en');
    expect(fp[3]).toBe('es');
    expect(fp[4]).toBe(false);
  });

  it('defaults piiConsent to false when not provided', () => {
    const fp1 = generateRequestFingerprint('Hello', 'en', 'es');
    const fp2 = generateRequestFingerprint('Hello', 'en', 'es', false);
    expect(fp1).toEqual(fp2);
  });

  it('handles Unicode text correctly', () => {
    const fp1 = generateRequestFingerprint('Привет мир', 'ru', 'en', false);
    const fp2 = generateRequestFingerprint('ПРИВЕТ МИР', 'ru', 'en', false);
    expect(fp1).toEqual(fp2);
  });

  it('handles emoji and special characters', () => {
    const fp1 = generateRequestFingerprint('Hello 👋 World', 'en', 'es', false);
    const fp2 = generateRequestFingerprint('hello 👋 world', 'en', 'es', false);
    expect(fp1).toEqual(fp2);
  });
});

describe('areRequestsEquivalent', () => {
  it('returns true for identical requests', () => {
    const req1 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es' };
    const req2 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es' };
    expect(areRequestsEquivalent(req1, req2)).toBe(true);
  });

  it('returns true for case-insensitive text matches', () => {
    const req1 = { text: 'Hello World', sourceLanguage: 'en', targetLanguage: 'es' };
    const req2 = { text: 'hello world', sourceLanguage: 'en', targetLanguage: 'es' };
    expect(areRequestsEquivalent(req1, req2)).toBe(true);
  });

  it('returns true for whitespace variations', () => {
    const req1 = { text: 'Hello world', sourceLanguage: 'en', targetLanguage: 'es' };
    const req2 = { text: '  Hello   world  ', sourceLanguage: 'en', targetLanguage: 'es' };
    expect(areRequestsEquivalent(req1, req2)).toBe(true);
  });

  it('returns false for different text', () => {
    const req1 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es' };
    const req2 = { text: 'Goodbye', sourceLanguage: 'en', targetLanguage: 'es' };
    expect(areRequestsEquivalent(req1, req2)).toBe(false);
  });

  it('returns false for different source languages', () => {
    const req1 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es' };
    const req2 = { text: 'Hello', sourceLanguage: 'fr', targetLanguage: 'es' };
    expect(areRequestsEquivalent(req1, req2)).toBe(false);
  });

  it('returns false for different target languages', () => {
    const req1 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es' };
    const req2 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'fr' };
    expect(areRequestsEquivalent(req1, req2)).toBe(false);
  });

  it('returns false for different PII consent', () => {
    const req1 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: false };
    const req2 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: true };
    expect(areRequestsEquivalent(req1, req2)).toBe(false);
  });

  it('handles missing piiConsent (defaults to false)', () => {
    const req1 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es' };
    const req2 = { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: false };
    expect(areRequestsEquivalent(req1, req2)).toBe(true);
  });

  it('normalizes language codes in comparison', () => {
    const req1 = { text: 'Hello', sourceLanguage: 'EN', targetLanguage: 'ES' };
    const req2 = { text: 'hello', sourceLanguage: 'en', targetLanguage: 'es' };
    expect(areRequestsEquivalent(req1, req2)).toBe(true);
  });
});

describe('Request Deduplication Integration', () => {
  it('generates query keys suitable for TanStack Query', () => {
    const fp = generateRequestFingerprint('Hello', 'en', 'es', false);
    
    // Query key should be an array
    expect(Array.isArray(fp)).toBe(true);
    
    // Query key should be serializable
    expect(() => JSON.stringify(fp)).not.toThrow();
    
    // Query key should be deterministic
    const fp2 = generateRequestFingerprint('Hello', 'en', 'es', false);
    expect(JSON.stringify(fp)).toBe(JSON.stringify(fp2));
  });

  it('ensures different requests get different cache entries', () => {
    const requests = [
      { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: false },
      { text: 'Goodbye', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: false },
      { text: 'Hello', sourceLanguage: 'fr', targetLanguage: 'es', piiConsent: false },
      { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'fr', piiConsent: false },
      { text: 'Hello', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: true },
    ];

    const fingerprints = requests.map(req =>
      generateRequestFingerprint(req.text, req.sourceLanguage, req.targetLanguage, req.piiConsent)
    );

    // All fingerprints should be unique
    const uniqueFingerprints = new Set(fingerprints.map(fp => JSON.stringify(fp)));
    expect(uniqueFingerprints.size).toBe(requests.length);
  });

  it('ensures equivalent requests get same cache entry', () => {
    const equivalentRequests = [
      { text: 'Hello World', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: false },
      { text: 'hello world', sourceLanguage: 'en', targetLanguage: 'es', piiConsent: false },
      { text: '  HELLO   WORLD  ', sourceLanguage: 'EN', targetLanguage: 'ES', piiConsent: false },
      { text: 'Hello\n\nWorld', sourceLanguage: 'en', targetLanguage: 'es' }, // piiConsent defaults to false
    ];

    const fingerprints = equivalentRequests.map(req =>
      generateRequestFingerprint(
        req.text,
        req.sourceLanguage,
        req.targetLanguage,
        req.piiConsent ?? false
      )
    );

    // All fingerprints should be identical
    const uniqueFingerprints = new Set(fingerprints.map(fp => JSON.stringify(fp)));
    expect(uniqueFingerprints.size).toBe(1);
  });
});
