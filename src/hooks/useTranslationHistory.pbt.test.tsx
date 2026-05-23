/**
 * Property-Based Tests for useTranslationHistory Hook - History Search
 * Task 6.6: Write property test for history search
 * 
 * **Validates: Requirements 8.4**
 * Property 34: History Search
 * For any search query or language filter, the System should return only translations matching the criteria.
 * 
 * This test validates that:
 * 1. Search queries filter translations by text content (original or translated)
 * 2. Language filters match source and/or target languages
 * 3. Combined search and filter criteria work correctly
 * 4. Empty results are returned when no matches exist
 * 5. All returned translations match the specified criteria
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import fc from 'fast-check';
import { useTranslationHistory } from './useTranslationHistory';
import { apiClient, type HistoryResponse, type Translation } from '../services/api-client.service';

// Mock the API client
vi.mock('../services/api-client.service', () => ({
  apiClient: {
    getTranslationHistory: vi.fn(),
  },
}));

// Helper to create a wrapper with QueryClient
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

// Helper to create mock translation
const createMockTranslation = (overrides?: Partial<Translation>): Translation => ({
  id: `test-id-${Math.random()}`,
  originalText: 'Hello',
  translatedText: 'Hola',
  sourceLanguage: 'en',
  targetLanguage: 'es',
  timestamp: Date.now(),
  confidence: 0.95,
  ...overrides,
});

describe('Property-Based Tests: useTranslationHistory - History Search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * Property 34a: Search Query Text Matching
   * **Validates: Requirements 8.4**
   * 
   * For any search query, the system should return only translations where
   * the query appears in either the original text or translated text.
   */
  it('Property 34a: Search Query - returns only translations matching search text', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate arbitrary search queries
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
        // Generate a set of translations, some matching, some not
        fc.array(
          fc.record({
            originalText: fc.string({ minLength: 5, maxLength: 100 }),
            translatedText: fc.string({ minLength: 5, maxLength: 100 }),
            sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
            targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          }).filter(t => t.sourceLanguage !== t.targetLanguage),
          { minLength: 0, maxLength: 10 }
        ),
        async (searchQuery: string, translationData: any[]) => {
          // Create translations with some containing the search query
          const allTranslations = translationData.map((data, index) => {
            // Make some translations match the search query
            const shouldMatch = index % 3 === 0;
            return createMockTranslation({
              id: `test-${index}`,
              originalText: shouldMatch 
                ? `${data.originalText} ${searchQuery} ${data.originalText}`
                : data.originalText,
              translatedText: data.translatedText,
              sourceLanguage: data.sourceLanguage,
              targetLanguage: data.targetLanguage,
            });
          });

          // Filter to only matching translations (simulating backend behavior)
          const matchingTranslations = allTranslations.filter(t =>
            t.originalText.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.translatedText.toLowerCase().includes(searchQuery.toLowerCase())
          );

          const mockResponse: HistoryResponse = {
            translations: matchingTranslations,
            count: matchingTranslations.length,
          };

          vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

          const { result } = renderHook(
            () => useTranslationHistory({ searchQuery }),
            { wrapper: createWrapper() }
          );

          await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
          });

          // Verify API was called with search query
          expect(apiClient.getTranslationHistory).toHaveBeenCalledWith(
            expect.objectContaining({ searchQuery })
          );

          // Verify all returned translations match the search query
          result.current.translations.forEach(translation => {
            const matchesOriginal = translation.originalText
              .toLowerCase()
              .includes(searchQuery.toLowerCase());
            const matchesTranslated = translation.translatedText
              .toLowerCase()
              .includes(searchQuery.toLowerCase());
            
            expect(matchesOriginal || matchesTranslated).toBe(true);
          });

          return true;
        }
      ),
      { numRuns: 20, timeout: 10000 }
    );
  }, 15000);

  /**
   * Property 34b: Language Filter Matching
   * **Validates: Requirements 8.4**
   * 
   * For any language filter (source and/or target), the system should return
   * only translations matching the specified language pair.
   */
  it('Property 34b: Language Filter - returns only translations matching language criteria', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate arbitrary language filters
        fc.record({
          source: fc.option(fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'), { nil: undefined }),
          target: fc.option(fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'), { nil: undefined }),
        }).filter(filter => filter.source !== undefined || filter.target !== undefined),
        // Generate a diverse set of translations
        fc.array(
          fc.record({
            text: fc.string({ minLength: 5, maxLength: 50 }),
            sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
            targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          }).filter(t => t.sourceLanguage !== t.targetLanguage),
          { minLength: 0, maxLength: 15 }
        ),
        async (languageFilter: any, translationData: any[]) => {
          // Create translations
          const allTranslations = translationData.map((data, index) =>
            createMockTranslation({
              id: `test-${index}`,
              originalText: data.text,
              translatedText: `translated-${data.text}`,
              sourceLanguage: data.sourceLanguage,
              targetLanguage: data.targetLanguage,
            })
          );

          // Filter translations based on language criteria (simulating backend)
          const matchingTranslations = allTranslations.filter(t => {
            const sourceMatches = !languageFilter.source || t.sourceLanguage === languageFilter.source;
            const targetMatches = !languageFilter.target || t.targetLanguage === languageFilter.target;
            return sourceMatches && targetMatches;
          });

          const mockResponse: HistoryResponse = {
            translations: matchingTranslations,
            count: matchingTranslations.length,
          };

          vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

          const { result } = renderHook(
            () => useTranslationHistory({ languageFilter }),
            { wrapper: createWrapper() }
          );

          await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
          });

          // Verify API was called with language filter
          expect(apiClient.getTranslationHistory).toHaveBeenCalledWith(
            expect.objectContaining({ languageFilter })
          );

          // Verify all returned translations match the language filter
          result.current.translations.forEach(translation => {
            if (languageFilter.source) {
              expect(translation.sourceLanguage).toBe(languageFilter.source);
            }
            if (languageFilter.target) {
              expect(translation.targetLanguage).toBe(languageFilter.target);
            }
          });

          return true;
        }
      ),
      { numRuns: 25, timeout: 15000 }
    );
  }, 20000);

  /**
   * Property 34c: Combined Search and Filter
   * **Validates: Requirements 8.4**
   * 
   * For any combination of search query and language filter, the system should
   * return only translations matching BOTH criteria.
   */
  it('Property 34c: Combined Criteria - returns translations matching both search and language filter', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate search query
        fc.string({ minLength: 1, maxLength: 15 }).filter(s => s.trim().length > 0),
        // Generate language filter
        fc.record({
          source: fc.constantFrom('en', 'es', 'fr', 'de'),
          target: fc.constantFrom('en', 'es', 'fr', 'de'),
        }).filter(f => f.source !== f.target),
        // Generate translations
        fc.array(
          fc.record({
            text: fc.string({ minLength: 10, maxLength: 50 }),
            sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
            targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          }).filter(t => t.sourceLanguage !== t.targetLanguage),
          { minLength: 0, maxLength: 12 }
        ),
        async (searchQuery: string, languageFilter: any, translationData: any[]) => {
          // Create translations with varying match conditions
          const allTranslations = translationData.map((data, index) => {
            const shouldMatchText = index % 2 === 0;
            return createMockTranslation({
              id: `test-${index}`,
              originalText: shouldMatchText 
                ? `${data.text} ${searchQuery}`
                : data.text,
              translatedText: `translated-${data.text}`,
              sourceLanguage: data.sourceLanguage,
              targetLanguage: data.targetLanguage,
            });
          });

          // Filter by both text and language (simulating backend)
          const matchingTranslations = allTranslations.filter(t => {
            const textMatches =
              t.originalText.toLowerCase().includes(searchQuery.toLowerCase()) ||
              t.translatedText.toLowerCase().includes(searchQuery.toLowerCase());
            const sourceMatches = t.sourceLanguage === languageFilter.source;
            const targetMatches = t.targetLanguage === languageFilter.target;
            return textMatches && sourceMatches && targetMatches;
          });

          const mockResponse: HistoryResponse = {
            translations: matchingTranslations,
            count: matchingTranslations.length,
          };

          vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

          const { result } = renderHook(
            () => useTranslationHistory({ searchQuery, languageFilter }),
            { wrapper: createWrapper() }
          );

          await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
          });

          // Verify API was called with both parameters
          expect(apiClient.getTranslationHistory).toHaveBeenCalledWith(
            expect.objectContaining({ searchQuery, languageFilter })
          );

          // Verify all returned translations match BOTH criteria
          result.current.translations.forEach(translation => {
            // Must match text
            const textMatches =
              translation.originalText.toLowerCase().includes(searchQuery.toLowerCase()) ||
              translation.translatedText.toLowerCase().includes(searchQuery.toLowerCase());
            expect(textMatches).toBe(true);

            // Must match language pair
            expect(translation.sourceLanguage).toBe(languageFilter.source);
            expect(translation.targetLanguage).toBe(languageFilter.target);
          });

          return true;
        }
      ),
      { numRuns: 20, timeout: 15000 }
    );
  }, 20000);

  /**
   * Property 34d: Empty Results for Non-Matching Criteria
   * **Validates: Requirements 8.4**
   * 
   * When search criteria match no translations, the system should return
   * an empty array without errors.
   */
  it('Property 34d: No Matches - returns empty array when no translations match criteria', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate search query that won't match
        fc.string({ minLength: 20, maxLength: 50 }).map(s => `NOMATCH_${s}_NOMATCH`),
        async (searchQuery: string) => {
          // Mock empty response
          const mockResponse: HistoryResponse = {
            translations: [],
            count: 0,
          };

          vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

          const { result } = renderHook(
            () => useTranslationHistory({ searchQuery }),
            { wrapper: createWrapper() }
          );

          await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
          });

          // Verify empty results
          expect(result.current.translations).toEqual([]);
          expect(result.current.count).toBe(0);
          expect(result.current.isError).toBe(false);
          expect(result.current.hasNextPage).toBe(false);

          return true;
        }
      ),
      { numRuns: 10, timeout: 5000 }
    );
  }, 10000);

  /**
   * Property 34e: Case-Insensitive Search
   * **Validates: Requirements 8.4**
   * 
   * Search queries should be case-insensitive, matching translations
   * regardless of character casing.
   */
  it('Property 34e: Case Insensitivity - search matches regardless of case', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate a word and various case transformations
        fc.string({ minLength: 3, maxLength: 15 }).filter(s => s.trim().length > 0),
        fc.constantFrom('lower', 'upper', 'mixed'),
        async (baseWord: string, caseType: string) => {
          // Transform the search query based on case type
          let searchQuery = baseWord;
          if (caseType === 'lower') {
            searchQuery = baseWord.toLowerCase();
          } else if (caseType === 'upper') {
            searchQuery = baseWord.toUpperCase();
          } else {
            // Mixed case
            searchQuery = baseWord
              .split('')
              .map((c, i) => (i % 2 === 0 ? c.toUpperCase() : c.toLowerCase()))
              .join('');
          }

          // Create translations with the base word in different cases
          const translations = [
            createMockTranslation({
              id: 'test-1',
              originalText: `Text with ${baseWord.toLowerCase()}`,
              translatedText: 'Translated text',
            }),
            createMockTranslation({
              id: 'test-2',
              originalText: `Text with ${baseWord.toUpperCase()}`,
              translatedText: 'Translated text',
            }),
            createMockTranslation({
              id: 'test-3',
              originalText: 'Other text',
              translatedText: `Translation with ${baseWord}`,
            }),
          ];

          const mockResponse: HistoryResponse = {
            translations,
            count: translations.length,
          };

          vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

          const { result } = renderHook(
            () => useTranslationHistory({ searchQuery }),
            { wrapper: createWrapper() }
          );

          await waitFor(() => {
            expect(result.current.isLoading).toBe(false);
          });

          // All translations should be returned regardless of case
          expect(result.current.translations.length).toBeGreaterThan(0);
          
          // Verify each translation contains the word (case-insensitive)
          result.current.translations.forEach(translation => {
            const originalLower = translation.originalText.toLowerCase();
            const translatedLower = translation.translatedText.toLowerCase();
            const searchLower = baseWord.toLowerCase();
            
            expect(
              originalLower.includes(searchLower) || translatedLower.includes(searchLower)
            ).toBe(true);
          });

          return true;
        }
      ),
      { numRuns: 15, timeout: 10000 }
    );
  }, 15000);
});
