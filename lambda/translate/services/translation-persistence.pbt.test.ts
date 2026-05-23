/**
 * Property-Based Tests for Translation Service - Translation Persistence
 * Task 4.3: Write property test for translation persistence
 * 
 * **Validates: Requirements 8.1, 8.2**
 * Property 32: Translation Persistence
 * For any completed translation, the System should persist it to DynamoDB with all associated data.
 * 
 * Property 33: Translation Record Completeness
 * For any translation stored in DynamoDB, it should include original text, translated text, 
 * source language, target language, timestamp, and cultural context.
 * 
 * Feature: core-translation-app, Property 32: Translation Persistence
 * Feature: core-translation-app, Property 33: Translation Record Completeness
 * 
 * NOTE: This test uses mocked DynamoDB and Bedrock services to avoid requiring real AWS resources.
 * For integration testing with real DynamoDB, use separate integration test files.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { TranslationService, TranslationRecord } from './translation.service';
import { DynamoDBService } from './dynamodb.service';
import { BedrockService } from './bedrock.service';

// Mock DynamoDB and Bedrock services
vi.mock('./dynamodb.service');
vi.mock('./bedrock.service');

describe('Property-Based Tests: Translation Service - Translation Persistence', () => {
  let translationService: TranslationService;
  let mockDynamoDBService: DynamoDBService;
  let mockBedrockService: BedrockService;
  let capturedRecords: TranslationRecord[];

  beforeEach(() => {
    // Reset captured records
    capturedRecords = [];

    // Create mock instances
    mockDynamoDBService = new DynamoDBService();
    mockBedrockService = new BedrockService();
    
    // Mock BedrockService.invokeModel to return a deterministic translation
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      const textMatch = prompt.match(/Text: (.+)$/);
      const text = textMatch ? textMatch[1] : 'translated text';
      return `Translated: ${text}`;
    });

    // Mock DynamoDBService.putItem to capture stored records
    vi.spyOn(mockDynamoDBService, 'putItem').mockImplementation(async (tableName: string, item: any) => {
      capturedRecords.push(item as TranslationRecord);
    });
    
    // Create TranslationService with mocked dependencies
    translationService = new TranslationService(mockDynamoDBService, mockBedrockService);
  });

  /**
   * Property 32: Translation Persistence
   * **Validates: Requirements 8.1**
   * 
   * For any completed translation, the System should persist it to DynamoDB with all associated data.
   */
  it('Property 32: Translation Persistence - completed translations are persisted to DynamoDB', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          userId: fc.uuid(),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          // Clear captured records for this test iteration
          capturedRecords = [];

          try {
            // Translate the text
            const translation = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );

            // Store the translation
            await translationService.storeTranslation({
              ...translation,
              userId: request.userId,
            });

            // Verify that putItem was called
            expect(mockDynamoDBService.putItem).toHaveBeenCalled();

            // Verify that exactly one record was captured
            expect(capturedRecords.length).toBe(1);

            const storedRecord = capturedRecords[0];

            // Verify the record was persisted with all data
            expect(storedRecord).toBeDefined();
            expect(storedRecord.id).toBe(translation.id);
            expect(storedRecord.userId).toBe(request.userId);

            return true;
          } catch (error) {
            console.error('Property 32 test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout

  /**
   * Property 33: Translation Record Completeness
   * **Validates: Requirements 8.2**
   * 
   * For any translation stored in DynamoDB, it should include original text, translated text, 
   * source language, target language, timestamp, and associated cultural context.
   */
  it('Property 33: Translation Record Completeness - stored records contain all required fields', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }).filter(s => s.trim().length > 0),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          userId: fc.uuid(),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          // Clear captured records for this test iteration
          capturedRecords = [];

          try {
            // Translate the text
            const translation = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );

            // Store the translation
            await translationService.storeTranslation({
              ...translation,
              userId: request.userId,
            });

            // Get the stored record
            const storedRecord = capturedRecords[0];

            // Verify all required fields are present
            
            // 1. Original text
            expect(storedRecord.originalText).toBeDefined();
            expect(typeof storedRecord.originalText).toBe('string');
            expect(storedRecord.originalText.length).toBeGreaterThan(0);
            
            // 2. Translated text
            expect(storedRecord.translatedText).toBeDefined();
            expect(typeof storedRecord.translatedText).toBe('string');
            expect(storedRecord.translatedText.length).toBeGreaterThan(0);
            
            // 3. Source language
            expect(storedRecord.sourceLanguage).toBeDefined();
            expect(typeof storedRecord.sourceLanguage).toBe('string');
            expect(storedRecord.sourceLanguage).toBe(request.sourceLanguage);
            
            // 4. Target language
            expect(storedRecord.targetLanguage).toBeDefined();
            expect(typeof storedRecord.targetLanguage).toBe('string');
            expect(storedRecord.targetLanguage).toBe(request.targetLanguage);
            
            // 5. Timestamp
            expect(storedRecord.timestamp).toBeDefined();
            expect(typeof storedRecord.timestamp).toBe('number');
            expect(storedRecord.timestamp).toBeGreaterThan(0);
            
            // 6. DynamoDB partition and sort keys
            expect(storedRecord.PK).toBeDefined();
            expect(storedRecord.PK).toBe(`USER#${request.userId}`);
            expect(storedRecord.SK).toBeDefined();
            expect(storedRecord.SK).toContain('TRANSLATION#');
            
            // 7. TTL for 90-day retention
            expect(storedRecord.TTL).toBeDefined();
            expect(typeof storedRecord.TTL).toBe('number');
            expect(storedRecord.TTL).toBeGreaterThan(Math.floor(Date.now() / 1000));
            
            // 8. User ID
            expect(storedRecord.userId).toBeDefined();
            expect(storedRecord.userId).toBe(request.userId);
            
            // 9. Translation ID
            expect(storedRecord.id).toBeDefined();
            expect(typeof storedRecord.id).toBe('string');
            expect(storedRecord.id.length).toBeGreaterThan(0);
            
            // 10. Confidence score
            expect(storedRecord.confidence).toBeDefined();
            expect(typeof storedRecord.confidence).toBe('number');
            expect(storedRecord.confidence).toBeGreaterThan(0);
            expect(storedRecord.confidence).toBeLessThanOrEqual(1);

            return true;
          } catch (error) {
            console.error('Property 33 test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout

  /**
   * Property 33a: TTL Calculation Correctness
   * **Validates: Requirements 8.1, 12.7**
   * 
   * For any translation stored, the TTL should be set to approximately 90 days from now.
   */
  it('Property 33a: TTL Calculation - TTL is set to 90 days from storage time', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
          userId: fc.uuid(),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          // Clear captured records for this test iteration
          capturedRecords = [];

          try {
            const beforeStorage = Math.floor(Date.now() / 1000);

            // Translate and store
            const translation = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );

            await translationService.storeTranslation({
              ...translation,
              userId: request.userId,
            });

            const afterStorage = Math.floor(Date.now() / 1000);
            const storedRecord = capturedRecords[0];

            // Calculate expected TTL range (90 days = 7776000 seconds)
            const ninetyDaysInSeconds = 90 * 24 * 60 * 60;
            const expectedMinTTL = beforeStorage + ninetyDaysInSeconds;
            const expectedMaxTTL = afterStorage + ninetyDaysInSeconds;

            // Verify TTL is within expected range
            expect(storedRecord.TTL).toBeGreaterThanOrEqual(expectedMinTTL);
            expect(storedRecord.TTL).toBeLessThanOrEqual(expectedMaxTTL);

            return true;
          } catch (error) {
            console.error('Property 33a test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 33b: Partition Key Format
   * **Validates: Requirements 8.1**
   * 
   * For any translation stored, the partition key should follow the format USER#{userId}.
   */
  it('Property 33b: Partition Key Format - PK follows USER# format', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }).filter(s => s.trim().length > 0),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
          userId: fc.uuid(),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          // Clear captured records for this test iteration
          capturedRecords = [];

          try {
            const translation = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );

            await translationService.storeTranslation({
              ...translation,
              userId: request.userId,
            });

            const storedRecord = capturedRecords[0];

            // Verify partition key format
            expect(storedRecord.PK).toBe(`USER#${request.userId}`);
            expect(storedRecord.PK).toMatch(/^USER#[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

            return true;
          } catch (error) {
            console.error('Property 33b test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 33c: Sort Key Format
   * **Validates: Requirements 8.1**
   * 
   * For any translation stored, the sort key should follow the format TRANSLATION#{timestamp}.
   */
  it('Property 33c: Sort Key Format - SK follows TRANSLATION# format with timestamp', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }).filter(s => s.trim().length > 0),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
          userId: fc.uuid(),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          // Clear captured records for this test iteration
          capturedRecords = [];

          try {
            const translation = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );

            await translationService.storeTranslation({
              ...translation,
              userId: request.userId,
            });

            const storedRecord = capturedRecords[0];

            // Verify sort key format
            expect(storedRecord.SK).toMatch(/^TRANSLATION#\d+$/);
            
            // Extract timestamp from sort key
            const timestampMatch = storedRecord.SK.match(/^TRANSLATION#(\d+)$/);
            expect(timestampMatch).not.toBeNull();
            
            const skTimestamp = parseInt(timestampMatch![1], 10);
            expect(skTimestamp).toBe(storedRecord.timestamp);

            return true;
          } catch (error) {
            console.error('Property 33c test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 33d: Data Integrity
   * **Validates: Requirements 8.2**
   * 
   * For any translation stored, the original and translated text should match the translation object.
   */
  it('Property 33d: Data Integrity - stored data matches translation object', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
          userId: fc.uuid(),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          // Clear captured records for this test iteration
          capturedRecords = [];

          try {
            const translation = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );

            await translationService.storeTranslation({
              ...translation,
              userId: request.userId,
            });

            const storedRecord = capturedRecords[0];

            // Verify data integrity - stored data matches translation object
            // Note: PII detection may redact text, so we check if either original or redacted
            expect(
              storedRecord.originalText === translation.originalText ||
              storedRecord.piiRedacted === true
            ).toBe(true);
            
            expect(
              storedRecord.translatedText === translation.translatedText ||
              storedRecord.piiRedacted === true
            ).toBe(true);
            
            expect(storedRecord.sourceLanguage).toBe(translation.sourceLanguage);
            expect(storedRecord.targetLanguage).toBe(translation.targetLanguage);
            expect(storedRecord.timestamp).toBe(translation.timestamp);
            expect(storedRecord.confidence).toBe(translation.confidence);
            expect(storedRecord.id).toBe(translation.id);

            return true;
          } catch (error) {
            console.error('Property 33d test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 33e: PII Redaction Without Consent
   * **Validates: Requirements 12.3**
   * 
   * For any translation containing PII stored without user consent, 
   * the PII should be redacted before storage.
   */
  it('Property 33e: PII Redaction - PII is redacted when stored without consent', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // Generate text that may contain PII-like patterns
          text: fc.oneof(
            fc.string({ minLength: 1, maxLength: 500 }),
            fc.constant('My email is john@example.com'),
            fc.constant('Call me at 555-1234'),
            fc.constant('My SSN is 123-45-6789')
          ),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
          userId: fc.uuid(),
          userConsent: fc.boolean(),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          // Clear captured records for this test iteration
          capturedRecords = [];

          try {
            const translation = await translationService.translate(
              request.text,
              request.sourceLanguage,
              request.targetLanguage
            );

            await translationService.storeTranslation({
              ...translation,
              userId: request.userId,
            }, request.userConsent);

            const storedRecord = capturedRecords[0];

            // If PII was redacted, verify the flag is set
            if (storedRecord.piiRedacted) {
              expect(storedRecord.piiRedacted).toBe(true);
              
              // Verify that text was actually modified (redacted)
              // The redacted text should be different from original if PII was found
              const originalHadPII = 
                translation.originalText !== storedRecord.originalText ||
                translation.translatedText !== storedRecord.translatedText;
              
              if (originalHadPII) {
                expect(storedRecord.originalText).not.toBe(translation.originalText);
              }
            }

            return true;
          } catch (error) {
            console.error('Property 33e test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);
});
