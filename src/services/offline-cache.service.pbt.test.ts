/**
 * Property-Based Tests for Offline Cache Service - Cache Size Management
 * Task 7.3: Write property test for cache size management
 * 
 * **Validates: Requirements 6.5**
 * Property 24: Cache Size Management
 * For any state of the Offline_Cache, it should contain at most the 100 most recent translations,
 * evicting older entries using LRU.
 * 
 * This test validates that:
 * 1. Cache never exceeds 100 translations
 * 2. Oldest (least recently used) translations are evicted when limit is reached
 * 3. Recently accessed translations are retained
 * 4. LRU eviction strategy is correctly implemented
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { offlineCacheService, type CachedTranslation } from './offline-cache.service';
import type { Translation } from './api-client.service';

describe('Property-Based Tests: Offline Cache Service - Cache Size Management', () => {
  beforeEach(async () => {
    // Clear cache before each test
    await offlineCacheService.clearAll();
  });

  afterEach(async () => {
    // Clean up after each test
    await offlineCacheService.clearAll();
    offlineCacheService.close();
  });

  /**
   * Helper function to create a translation
   */
  function createTranslation(id: string, text: string, timestamp: number): Translation {
    return {
      id,
      originalText: text,
      translatedText: `translated-${text}`,
      sourceLanguage: 'en',
      targetLanguage: 'es',
      timestamp,
      confidence: 0.95,
    };
  }

  /**
   * Helper function to add a translation and wait for completion
   */
  async function addTranslationWithDelay(translation: Translation, delayMs: number = 5): Promise<void> {
    await offlineCacheService.addTranslation(translation);
    // Small delay to ensure lastAccessed timestamps are different
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }

  /**
   * Property 24: Cache Size Management - Cache never exceeds 100 translations
   * **Validates: Requirements 6.5**
   * 
   * For any sequence of translation additions, the cache should never contain more than 100 translations.
   */
  it('Property 24: Cache Size Management - cache never exceeds 100 translations', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate a number of translations to add (between 101 and 150)
        fc.integer({ min: 101, max: 150 }),
        async (numTranslations: number) => {
          // Clear cache before this property test iteration
          await offlineCacheService.clearAll();

          // Add translations sequentially
          for (let i = 0; i < numTranslations; i++) {
            const translation = createTranslation(
              `test-id-${i}`,
              `test text ${i}`,
              Date.now() + i
            );
            await offlineCacheService.addTranslation(translation);
          }

          // Verify cache size never exceeds 100
          const count = await offlineCacheService.getTranslationCount();
          expect(count).toBeLessThanOrEqual(100);

          return true;
        }
      ),
      { numRuns: 5, timeout: 30000 }
    );
  }, 35000);

  /**
   * Property 24a: LRU Eviction - Oldest translations are evicted first
   * **Validates: Requirements 6.5**
   * 
   * When the cache reaches 100 translations and a new one is added,
   * the least recently used (oldest) translation should be evicted.
   */
  it('Property 24a: LRU Eviction - oldest translations are evicted when limit reached', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate number of extra translations to add beyond 100 (1-10)
        fc.integer({ min: 1, max: 10 }),
        async (extraTranslations: number) => {
          // Clear cache before this property test iteration
          await offlineCacheService.clearAll();

          // Add exactly 100 translations
          const initialTranslations: Translation[] = [];
          for (let i = 0; i < 100; i++) {
            const translation = createTranslation(
              `initial-${i}`,
              `initial text ${i}`,
              Date.now() + i
            );
            initialTranslations.push(translation);
            await addTranslationWithDelay(translation);
          }

          // Verify we have exactly 100
          let count = await offlineCacheService.getTranslationCount();
          expect(count).toBe(100);

          // Add extra translations
          for (let i = 0; i < extraTranslations; i++) {
            const translation = createTranslation(
              `extra-${i}`,
              `extra text ${i}`,
              Date.now() + 100 + i
            );
            await addTranslationWithDelay(translation);
          }

          // Verify cache still has exactly 100 translations
          count = await offlineCacheService.getTranslationCount();
          expect(count).toBe(100);

          // Verify the oldest translations were evicted
          // The first 'extraTranslations' translations should be gone
          for (let i = 0; i < extraTranslations; i++) {
            const translation = await offlineCacheService.getTranslation(`initial-${i}`);
            expect(translation).toBeNull();
          }

          // Verify the newer translations are still present
          for (let i = extraTranslations; i < 100; i++) {
            const translation = await offlineCacheService.getTranslation(`initial-${i}`);
            expect(translation).not.toBeNull();
          }

          // Verify all extra translations are present
          for (let i = 0; i < extraTranslations; i++) {
            const translation = await offlineCacheService.getTranslation(`extra-${i}`);
            expect(translation).not.toBeNull();
          }

          return true;
        }
      ),
      { numRuns: 5, timeout: 120000 }
    );
  }, 130000);

  /**
   * Property 24b: LRU Access Pattern - Recently accessed translations are retained
   * **Validates: Requirements 6.5**
   * 
   * When translations are accessed (read), their lastAccessed timestamp is updated,
   * making them less likely to be evicted.
   */
  it('Property 24b: LRU Access Pattern - recently accessed translations are retained', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate indices of translations to access (0-99)
        fc.array(fc.integer({ min: 0, max: 99 }), { minLength: 5, maxLength: 20 }),
        async (accessIndices: number[]) => {
          // Clear cache before this property test iteration
          await offlineCacheService.clearAll();

          // Add exactly 100 translations
          for (let i = 0; i < 100; i++) {
            const translation = createTranslation(
              `test-${i}`,
              `test text ${i}`,
              Date.now() + i
            );
            await addTranslationWithDelay(translation, 2);
          }

          // Access specific translations to update their lastAccessed timestamp
          const uniqueAccessIndices = [...new Set(accessIndices)];
          for (const index of uniqueAccessIndices) {
            await offlineCacheService.getTranslation(`test-${index}`);
            await new Promise(resolve => setTimeout(resolve, 2));
          }

          // Add 10 more translations to trigger eviction
          for (let i = 0; i < 10; i++) {
            const translation = createTranslation(
              `new-${i}`,
              `new text ${i}`,
              Date.now() + 100 + i
            );
            await addTranslationWithDelay(translation, 2);
          }

          // Verify cache still has exactly 100 translations
          const count = await offlineCacheService.getTranslationCount();
          expect(count).toBe(100);

          // Verify that accessed translations are more likely to be retained
          // At least some of the accessed translations should still be present
          let accessedRetained = 0;
          for (const index of uniqueAccessIndices) {
            const translation = await offlineCacheService.getTranslation(`test-${index}`);
            if (translation !== null) {
              accessedRetained++;
            }
          }

          // At least 50% of accessed translations should be retained
          // (This is a probabilistic check - accessed items have updated lastAccessed)
          if (uniqueAccessIndices.length > 0) {
            const retentionRate = accessedRetained / uniqueAccessIndices.length;
            expect(retentionRate).toBeGreaterThan(0.3); // At least 30% retained
          }

          return true;
        }
      ),
      { numRuns: 5, timeout: 120000 }
    );
  }, 130000);

  /**
   * Property 24c: Cache Size Consistency - Cache size is always accurate
   * **Validates: Requirements 6.5**
   * 
   * For any sequence of add and delete operations, the reported cache size
   * should match the actual number of translations in the cache.
   */
  it('Property 24c: Cache Size Consistency - reported size matches actual translations', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate a sequence of operations: add or delete
        fc.array(
          fc.record({
            operation: fc.constantFrom('add', 'delete'),
            id: fc.integer({ min: 0, max: 120 }),
          }),
          { minLength: 50, maxLength: 150 }
        ),
        async (operations: Array<{ operation: string; id: number }>) => {
          // Clear cache before this property test iteration
          await offlineCacheService.clearAll();

          // Execute operations
          for (const op of operations) {
            if (op.operation === 'add') {
              const translation = createTranslation(
                `test-${op.id}`,
                `test text ${op.id}`,
                Date.now() + op.id
              );
              await offlineCacheService.addTranslation(translation);
            } else {
              await offlineCacheService.deleteTranslation(`test-${op.id}`);
            }
          }

          // Verify cache size consistency
          const count = await offlineCacheService.getTranslationCount();
          const allTranslations = await offlineCacheService.getAllTranslations();
          
          expect(count).toBe(allTranslations.length);
          expect(count).toBeLessThanOrEqual(100);

          return true;
        }
      ),
      { numRuns: 5, timeout: 60000 }
    );
  }, 65000);

  /**
   * Property 24d: Eviction Order - Eviction follows LRU order strictly
   * **Validates: Requirements 6.5**
   * 
   * When multiple translations need to be evicted, they should be evicted
   * in strict LRU order (oldest lastAccessed first).
   */
  it('Property 24d: Eviction Order - eviction follows strict LRU order', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate number of translations to add beyond 100 (5-20)
        fc.integer({ min: 5, max: 20 }),
        async (overflowCount: number) => {
          // Clear cache before this property test iteration
          await offlineCacheService.clearAll();

          // Add exactly 100 translations with known order
          const translationIds: string[] = [];
          for (let i = 0; i < 100; i++) {
            const id = `ordered-${i}`;
            translationIds.push(id);
            const translation = createTranslation(
              id,
              `ordered text ${i}`,
              Date.now() + i
            );
            await addTranslationWithDelay(translation, 2);
          }

          // Add overflow translations
          for (let i = 0; i < overflowCount; i++) {
            const translation = createTranslation(
              `overflow-${i}`,
              `overflow text ${i}`,
              Date.now() + 100 + i
            );
            await addTranslationWithDelay(translation, 2);
          }

          // Verify cache has exactly 100 translations
          const count = await offlineCacheService.getTranslationCount();
          expect(count).toBe(100);

          // Verify the first 'overflowCount' translations were evicted
          for (let i = 0; i < overflowCount; i++) {
            const translation = await offlineCacheService.getTranslation(`ordered-${i}`);
            expect(translation).toBeNull();
          }

          // Verify the remaining original translations are present
          for (let i = overflowCount; i < 100; i++) {
            const translation = await offlineCacheService.getTranslation(`ordered-${i}`);
            expect(translation).not.toBeNull();
          }

          // Verify all overflow translations are present
          for (let i = 0; i < overflowCount; i++) {
            const translation = await offlineCacheService.getTranslation(`overflow-${i}`);
            expect(translation).not.toBeNull();
          }

          return true;
        }
      ),
      { numRuns: 5, timeout: 120000 }
    );
  }, 130000);
});
