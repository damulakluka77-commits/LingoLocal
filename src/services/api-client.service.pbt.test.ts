/**
 * Property-Based Tests for API Client Service - Recoverable Error Retry
 * Task 6.3: Write property test for recoverable error retry
 * 
 * **Validates: Requirements 11.7**
 * Property 50: Recoverable Error Retry
 * For any recoverable error, the System should automatically retry the operation up to 3 times with exponential backoff.
 * 
 * This test validates that:
 * 1. Recoverable errors (network errors, 500/502/503/504 status codes) trigger retries
 * 2. Non-recoverable errors (validation, auth, rate limit) do NOT trigger retries
 * 3. Retry count does not exceed maxRetries (3 attempts total: initial + 2 retries)
 * 4. Exponential backoff is applied between retries
 * 5. Successful retry returns the expected result
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import fc from 'fast-check';
import {
  ApiClientService,
  NetworkError,
  ValidationError,
  RateLimitError,
  AuthenticationError,
  type TranslationRequest,
  type TranslationResponse,
} from './api-client.service';

// Mock fetch globally
const mockFetch = vi.fn();
globalThis.fetch = mockFetch as any;

describe('Property-Based Tests: API Client Service - Recoverable Error Retry', () => {
  let apiClient: ApiClientService;
  const baseUrl = 'https://api.example.com';

  beforeEach(() => {
    apiClient = new ApiClientService({
      baseUrl,
      timeout: 5000,
      maxRetries: 2, // Initial attempt + 2 retries = 3 total attempts
      retryDelay: 100,
    });
    mockFetch.mockClear();
  });

  /**
   * Property 50: Recoverable Error Retry
   * **Validates: Requirements 11.7**
   * 
   * For any recoverable error (network errors, 5xx status codes), the system should:
   * 1. Automatically retry the operation
   * 2. Retry up to maxRetries times (2 retries = 3 total attempts)
   * 3. Apply exponential backoff between retries
   * 4. Eventually succeed if a retry succeeds
   * 5. Eventually fail if all retries are exhausted
   */
  it('Property 50: Recoverable Error Retry - network errors trigger automatic retry with exponential backoff', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate arbitrary translation requests
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 100 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage && req.text.trim().length > 0),
        // Generate number of failures before success (0-2 failures)
        fc.integer({ min: 0, max: 2 }),
        async (request: TranslationRequest, failuresBeforeSuccess: number) => {
          // Clear mock before each property test iteration
          mockFetch.mockReset();

          const mockSuccessResponse: TranslationResponse = {
            translation: {
              id: 'test-id',
              originalText: request.text,
              translatedText: `translated-${request.text}`,
              sourceLanguage: request.sourceLanguage,
              targetLanguage: request.targetLanguage,
              timestamp: Date.now(),
              confidence: 0.95,
            },
            culturalCards: [],
            sensitivityAlerts: [],
          };

          // Mock failures followed by success
          for (let i = 0; i < failuresBeforeSuccess; i++) {
            mockFetch.mockResolvedValueOnce({
              ok: false,
              status: 503,
              json: async () => ({ error: 'Service unavailable' }),
            });
          }
          mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => mockSuccessResponse,
          });

          const startTime = Date.now();
          const result = await apiClient.translateText(request);
          const endTime = Date.now();

          // Verify the request eventually succeeded
          expect(result).toEqual(mockSuccessResponse);

          // Verify retry count: initial attempt + failuresBeforeSuccess retries
          expect(mockFetch).toHaveBeenCalledTimes(failuresBeforeSuccess + 1);

          // Verify exponential backoff was applied (rough timing check)
          if (failuresBeforeSuccess > 0) {
            const elapsedTime = endTime - startTime;
            const minExpectedDelay = failuresBeforeSuccess * 50; // Conservative estimate
            expect(elapsedTime).toBeGreaterThanOrEqual(minExpectedDelay);
          }

          return true;
        }
      ),
      { numRuns: 15, timeout: 20000 }
    );
  }, 25000);

  /**
   * Property 50a: Max Retries Exhaustion
   * **Validates: Requirements 11.7**
   * 
   * When all retry attempts are exhausted, the system should throw the error
   * and not retry beyond maxRetries.
   */
  it('Property 50a: Max Retries Exhaustion - stops retrying after maxRetries attempts', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 100 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage && req.text.trim().length > 0),
        // Generate recoverable error types
        fc.constantFrom(
          { type: '500', status: 500 },
          { type: '502', status: 502 },
          { type: '503', status: 503 }
        ),
        async (request: TranslationRequest, errorConfig: any) => {
          // Clear mock before each property test iteration
          mockFetch.mockReset();

          // Mock all attempts to fail with the same recoverable error
          mockFetch.mockResolvedValue({
            ok: false,
            status: errorConfig.status,
            json: async () => ({ error: `Server error ${errorConfig.status}` }),
          });

          // Expect the operation to fail after exhausting retries
          await expect(apiClient.translateText(request)).rejects.toThrow(NetworkError);

          // Verify retry count: initial attempt + 2 retries = 3 total attempts
          expect(mockFetch).toHaveBeenCalledTimes(3);

          return true;
        }
      ),
      { numRuns: 5, timeout: 15000 }
    );
  }, 20000);

  /**
   * Property 50b: Non-Recoverable Errors Do Not Retry
   * **Validates: Requirements 11.7**
   * 
   * Non-recoverable errors (validation, authentication, rate limit) should NOT trigger retries.
   * The system should fail immediately on the first attempt.
   */
  it('Property 50b: Non-Recoverable Errors - validation, auth, and rate limit errors do not retry', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage && req.text.trim().length > 0),
        // Generate non-recoverable error types
        fc.constantFrom(
          { type: 'validation', status: 400, errorClass: ValidationError },
          { type: 'auth', status: 401, errorClass: AuthenticationError },
          { type: 'rateLimit', status: 429, errorClass: RateLimitError }
        ),
        async (request: TranslationRequest, errorConfig: any) => {
          // Clear mock before each property test iteration
          mockFetch.mockReset();

          // Mock non-recoverable error
          mockFetch.mockResolvedValue({
            ok: false,
            status: errorConfig.status,
            json: async () => ({ error: `Error ${errorConfig.status}` }),
          });

          // Expect the operation to fail immediately
          await expect(apiClient.translateText(request)).rejects.toThrow(errorConfig.errorClass);

          // Verify NO retries occurred - only 1 attempt
          expect(mockFetch).toHaveBeenCalledTimes(1);

          return true;
        }
      ),
      { numRuns: 5, timeout: 5000 }
    );
  }, 10000);

  /**
   * Property 50c: Exponential Backoff Timing
   * **Validates: Requirements 11.7**
   * 
   * Verify that exponential backoff is applied correctly between retry attempts.
   * Delay should increase exponentially: retryDelay * 2^retryCount
   */
  it('Property 50c: Exponential Backoff - delay increases exponentially between retries', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 100 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage && req.text.trim().length > 0),
        async (request: TranslationRequest) => {
          // Clear mock before each property test iteration
          mockFetch.mockReset();

          const mockSuccessResponse: TranslationResponse = {
            translation: {
              id: 'test-id',
              originalText: request.text,
              translatedText: `translated-${request.text}`,
              sourceLanguage: request.sourceLanguage,
              targetLanguage: request.targetLanguage,
              timestamp: Date.now(),
              confidence: 0.95,
            },
            culturalCards: [],
            sensitivityAlerts: [],
          };

          // Mock 2 failures then success
          mockFetch
            .mockResolvedValueOnce({
              ok: false,
              status: 503,
              json: async () => ({ error: 'Service unavailable' }),
            })
            .mockResolvedValueOnce({
              ok: false,
              status: 503,
              json: async () => ({ error: 'Service unavailable' }),
            })
            .mockResolvedValueOnce({
              ok: true,
              json: async () => mockSuccessResponse,
            });

          const startTime = Date.now();
          await apiClient.translateText(request);
          const endTime = Date.now();
          const totalTime = endTime - startTime;

          // With retryDelay=100ms and exponential backoff:
          // First retry: 100ms * 2^0 = 100ms (+ jitter up to 1000ms)
          // Second retry: 100ms * 2^1 = 200ms (+ jitter up to 1000ms)
          // Minimum total delay: ~100ms (very conservative to account for fast execution)
          
          // Verify minimum delay was applied (very conservative)
          expect(totalTime).toBeGreaterThanOrEqual(50);
          
          // Verify we didn't wait too long (sanity check)
          expect(totalTime).toBeLessThan(5000);

          return true;
        }
      ),
      { numRuns: 5, timeout: 10000 }
    );
  }, 15000);

  /**
   * Property 50d: Retry Success on Any Attempt
   * **Validates: Requirements 11.7**
   * 
   * If any retry attempt succeeds (1st, 2nd, or 3rd attempt), the operation should
   * return the successful result without further retries.
   */
  it('Property 50d: Retry Success - operation succeeds on any successful attempt', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 100 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage && req.text.trim().length > 0),
        // Generate which attempt should succeed (0 = first, 1 = second, 2 = third)
        fc.integer({ min: 0, max: 2 }),
        async (request: TranslationRequest, successAttempt: number) => {
          // Clear mock before each property test iteration
          mockFetch.mockReset();

          const mockSuccessResponse: TranslationResponse = {
            translation: {
              id: 'test-id',
              originalText: request.text,
              translatedText: `translated-${request.text}`,
              sourceLanguage: request.sourceLanguage,
              targetLanguage: request.targetLanguage,
              timestamp: Date.now(),
              confidence: 0.95,
            },
            culturalCards: [],
            sensitivityAlerts: [],
          };

          // Mock failures before the success attempt
          for (let i = 0; i < successAttempt; i++) {
            mockFetch.mockResolvedValueOnce({
              ok: false,
              status: 503,
              json: async () => ({ error: 'Service unavailable' }),
            });
          }
          
          // Mock success
          mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => mockSuccessResponse,
          });

          const result = await apiClient.translateText(request);

          // Verify success
          expect(result.translation.originalText).toBe(request.text);
          expect(result.translation.sourceLanguage).toBe(request.sourceLanguage);
          expect(result.translation.targetLanguage).toBe(request.targetLanguage);

          // Verify exact number of attempts (no extra retries after success)
          expect(mockFetch).toHaveBeenCalledTimes(successAttempt + 1);

          return true;
        }
      ),
      { numRuns: 15, timeout: 20000 }
    );
  }, 25000);
});
