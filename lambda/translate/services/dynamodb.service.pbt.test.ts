/**
 * Property-Based Tests for DynamoDB Service - Lexicon Storage
 * Task 3.2: Write property test for DynamoDB service
 * 
 * **Validates: Requirements 5.1**
 * Property 17: Lexicon Storage
 * For any phrase-context pair, storing it in the Cultural_Lexicon should persist it to DynamoDB
 * 
 * NOTE: This test uses mocked DynamoDB to avoid requiring real AWS resources.
 * For integration testing with real DynamoDB, use separate integration test files.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { DynamoDBService } from './dynamodb.service';
import { LexiconService, CulturalContext } from './lexicon.service';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';

// Mock storage for DynamoDB operations
const mockStorage = new Map<string, any>();

// Mock DynamoDB Client to avoid requiring real AWS resources
vi.mock('@aws-sdk/client-dynamodb', () => {
  return {
    DynamoDBClient: class MockDynamoDBClient {
      async send(command: any) {
        const commandName = command.constructor.name;
        
        if (commandName === 'PutItemCommand') {
          const key = JSON.stringify({
            PK: command.input.Item.PK.S,
            SK: command.input.Item.SK.S,
          });
          mockStorage.set(key, command.input.Item);
          return {};
        }
        
        if (commandName === 'GetItemCommand') {
          const key = JSON.stringify({
            PK: command.input.Key.PK.S,
            SK: command.input.Key.SK.S,
          });
          const item = mockStorage.get(key);
          return item ? { Item: item } : {};
        }
        
        if (commandName === 'QueryCommand') {
          const results: any[] = [];
          for (const [, item] of mockStorage.entries()) {
            // Simple PK matching for queries
            if (command.input.ExpressionAttributeValues?.[':pk']?.S === item.PK.S) {
              results.push(item);
            }
          }
          return { Items: results };
        }
        
        return {};
      }
    },
    PutItemCommand: class PutItemCommand {
      constructor(public input: any) {}
    },
    GetItemCommand: class GetItemCommand {
      constructor(public input: any) {}
    },
    QueryCommand: class QueryCommand {
      constructor(public input: any) {}
    },
  };
});

describe('Property-Based Tests: DynamoDB Service - Lexicon Storage', () => {
  let dynamoDBService: DynamoDBService;
  let lexiconService: LexiconService;
  const testTableName = process.env.CULTURAL_LEXICON_TABLE_NAME || 'lingolocal-cultural-lexicon-test';

  beforeEach(() => {
    // Clear mock storage before each test
    mockStorage.clear();
    
    dynamoDBService = new DynamoDBService();
    lexiconService = new LexiconService(dynamoDBService);
  });

  /**
   * Property 17: Lexicon Storage
   * **Validates: Requirements 5.1**
   * 
   * For any phrase-context pair, storing it in the Cultural_Lexicon should persist it to DynamoDB
   * and the data should be retrievable correctly.
   */
  it('Property 17: Lexicon Storage - any phrase-context pair stored should be retrievable', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate arbitrary phrase-context pairs
        fc.record({
          phrase: fc.string({ minLength: 1, maxLength: 200 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          literalTranslation: fc.string({ minLength: 1, maxLength: 500 }),
          culturalMeaning: fc.string({ minLength: 1, maxLength: 1000 }),
          usageContext: fc.string({ minLength: 1, maxLength: 500 }),
          examples: fc.array(fc.string({ minLength: 1, maxLength: 200 }), { minLength: 1, maxLength: 5 }),
          type: fc.constantFrom('PROVERB', 'IDIOM', 'CUSTOM') as fc.Arbitrary<'PROVERB' | 'IDIOM' | 'CUSTOM'>,
          category: fc.constantFrom('religion', 'family', 'business', 'greeting', 'food'),
          confidence: fc.double({ min: 0, max: 1, noNaN: true }),
        }),
        async (contextData) => {
          // Skip if source and target languages are the same (not a valid translation scenario)
          if (contextData.sourceLanguage === contextData.targetLanguage) {
            return true;
          }

          const culturalContext: CulturalContext = {
            phrase: contextData.phrase,
            sourceLanguage: contextData.sourceLanguage,
            targetLanguage: contextData.targetLanguage,
            literalTranslation: contextData.literalTranslation,
            culturalMeaning: contextData.culturalMeaning,
            usageContext: contextData.usageContext,
            examples: contextData.examples,
            type: contextData.type,
            category: contextData.category,
            confidence: contextData.confidence,
          };

          try {
            // Store the cultural context
            await lexiconService.storeContext(culturalContext);

            // Retrieve the stored context
            const retrievedContext = await lexiconService.getContext(
              contextData.phrase,
              contextData.sourceLanguage,
              contextData.targetLanguage
            );

            // Verify the context was stored and retrieved correctly
            expect(retrievedContext).not.toBeNull();
            
            if (retrievedContext) {
              // Verify all fields match (normalized phrase comparison)
              expect(retrievedContext.phrase.toLowerCase().trim().replace(/\s+/g, ' ')).toBe(
                contextData.phrase.toLowerCase().trim().replace(/\s+/g, ' ')
              );
              expect(retrievedContext.sourceLanguage).toBe(contextData.sourceLanguage);
              expect(retrievedContext.targetLanguage).toBe(contextData.targetLanguage);
              expect(retrievedContext.literalTranslation).toBe(contextData.literalTranslation);
              expect(retrievedContext.culturalMeaning).toBe(contextData.culturalMeaning);
              expect(retrievedContext.usageContext).toBe(contextData.usageContext);
              expect(retrievedContext.examples).toEqual(contextData.examples);
              expect(retrievedContext.type).toBe(contextData.type);
              expect(retrievedContext.category).toBe(contextData.category);
              expect(retrievedContext.confidence).toBe(contextData.confidence);
            }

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
});
