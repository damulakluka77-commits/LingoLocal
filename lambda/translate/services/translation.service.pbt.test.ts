/**
 * Property-Based Tests for Translation Service - Translation Request Processing
 * Task 4.2: Write property test for translation request processing
 * 
 * **Validates: Requirements 2.1**
 * Property 1: Translation Request Processing
 * For any valid translation request with non-empty text and supported language pair, 
 * the Translation_Engine should return a translated text result.
 * 
 * Feature: core-translation-app, Property 1: Translation Request Processing
 * 
 * NOTE: This test uses mocked BedrockService to avoid requiring real AWS resources.
 * For integration testing with real Bedrock, use separate integration test files.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { TranslationService } from './translation.service';
import { DynamoDBService } from './dynamodb.service';
import { BedrockService } from './bedrock.service';

// Mock DynamoDB and Bedrock services
vi.mock('./dynamodb.service');
vi.mock('./bedrock.service');

describe('Property-Based Tests: Translation Service - Translation Request Processing', () => {
  let translationService: TranslationService;
  let mockDynamoDBService: DynamoDBService;
  let mockBedrockService: BedrockService;

  beforeEach(() => {
    // Create mock instances
    mockDynamoDBService = new DynamoDBService();
    mockBedrockService = new BedrockService();
    
    // Mock BedrockService.invokeModel to return a deterministic translation
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      // Extract the text from the prompt and return a mock translation
      const textMatch = prompt.match(/Text: (.+)$/);
      const text = textMatch ? textMatch[1] : 'translated text';
      return `Translated: ${text}`;
    });
    
    // Create TranslationService with mocked dependencies
    translationService = new TranslationService(mockDynamoDBService, mockBedrockService);
  });

  /**
   * Property 1: Translation Request Processing
   * **Validates: Requirements 2.1**
   * 
   * For any valid translation request with non-empty text and supported language pair, 
   * the Translation_Engine should return a translated text result.
   */
  it('Property 1: Translation Request Processing - valid requests return translated text', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate arbitrary valid translation requests
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 5000 }),
          sourceLanguage: fc.constantFrom(
            'en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko',
            'ha', 'yo', 'ig' // Nigerian languages
          ),
          targetLanguage: fc.constantFrom(
            'en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko',
            'ha', 'yo', 'ig' // Nigerian languages
          ),
        }),
        async (request) => {
          try {
            // Call the translate method
            const result = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify the result has all required fields
            expect(result).toBeDefined();
            expect(result.id).toBeDefined();
            expect(typeof result.id).toBe('string');
            expect(result.id.length).toBeGreaterThan(0);
            
            // Verify original text is preserved
            expect(result.originalText).toBe(request.text);
            
            // Verify translated text is returned and non-empty
            expect(result.translatedText).toBeDefined();
            expect(typeof result.translatedText).toBe('string');
            expect(result.translatedText.length).toBeGreaterThan(0);
            
            // Verify language fields are preserved
            expect(result.sourceLanguage).toBe(request.sourceLanguage);
            expect(result.targetLanguage).toBe(request.targetLanguage);
            
            // Verify timestamp is set
            expect(result.timestamp).toBeDefined();
            expect(typeof result.timestamp).toBe('number');
            expect(result.timestamp).toBeGreaterThan(0);
            
            // Verify confidence score is present
            expect(result.confidence).toBeDefined();
            expect(typeof result.confidence).toBe('number');
            expect(result.confidence).toBeGreaterThan(0);
            expect(result.confidence).toBeLessThanOrEqual(1);
            
            return true;
          } catch (error) {
            console.error('Property test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout

  /**
   * Property 1a: Empty text validation
   * **Validates: Requirements 2.1**
   * 
   * Translation requests with empty text should be rejected.
   */
  it('Property 1a: Empty text validation - empty text throws error', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.constantFrom('', '   ', '\t', '\n'),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }),
        async (request) => {
          try {
            await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );
            // Should not reach here - empty text should throw error
            return false;
          } catch (error) {
            // Verify error message indicates empty text
            expect(error).toBeInstanceOf(Error);
            expect((error as Error).message).toContain('empty');
            return true;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 1b: Maximum length validation
   * **Validates: Requirements 2.1**
   * 
   * Translation requests exceeding 5000 characters should be rejected.
   */
  it('Property 1b: Maximum length validation - text over 5000 chars throws error', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 5001, maxLength: 10000 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }),
        async (request) => {
          try {
            await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );
            // Should not reach here - text over 5000 chars should throw error
            return false;
          } catch (error) {
            // Verify error message indicates maximum length exceeded
            expect(error).toBeInstanceOf(Error);
            expect((error as Error).message).toContain('maximum length');
            return true;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 1c: Missing language validation
   * **Validates: Requirements 2.1**
   * 
   * Translation requests with missing source or target language should be rejected.
   */
  it('Property 1c: Missing language validation - missing languages throw error', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 100 }),
          sourceLanguage: fc.option(fc.constantFrom('en', 'es', 'fr'), { nil: '' }),
          targetLanguage: fc.option(fc.constantFrom('en', 'es', 'fr'), { nil: '' }),
        }).filter(req => !req.sourceLanguage || !req.targetLanguage),
        async (request) => {
          try {
            await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );
            // Should not reach here - missing language should throw error
            return false;
          } catch (error) {
            // Verify error message indicates missing language
            expect(error).toBeInstanceOf(Error);
            expect((error as Error).message).toContain('required');
            return true;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 1d: Nigerian language support
   * **Validates: Requirements 2.1, 13.1, 13.2, 13.3**
   * 
   * Translation requests with Nigerian languages (Hausa, Yoruba, Igbo) should be processed
   * successfully and return results.
   */
  it('Property 1d: Nigerian language support - Hausa, Yoruba, Igbo translations work', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('ha', 'yo', 'ig', 'en'),
          targetLanguage: fc.constantFrom('ha', 'yo', 'ig', 'en'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            const result = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify translation completed successfully
            expect(result).toBeDefined();
            expect(result.translatedText).toBeDefined();
            expect(result.translatedText.length).toBeGreaterThan(0);
            
            // Verify Nigerian language codes are preserved
            expect(result.sourceLanguage).toBe(request.sourceLanguage);
            expect(result.targetLanguage).toBe(request.targetLanguage);
            
            return true;
          } catch (error) {
            console.error('Nigerian language translation failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 1e: Translation consistency
   * **Validates: Requirements 2.1**
   * 
   * Identical translation requests should produce identical results (due to caching).
   */
  it('Property 1e: Translation consistency - identical requests produce identical results', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            // Make two identical translation requests
            const result1 = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            const result2 = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify translated text is identical
            expect(result2.translatedText).toBe(result1.translatedText);
            
            // Verify language fields are identical
            expect(result2.sourceLanguage).toBe(result1.sourceLanguage);
            expect(result2.targetLanguage).toBe(result1.targetLanguage);
            
            return true;
          } catch (error) {
            console.error('Translation consistency test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);
});
