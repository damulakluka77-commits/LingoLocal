/**
 * Property-Based Tests for Lexicon Fallback Generation
 * Task 4.8: Write property test for lexicon fallback generation
 * 
 * **Validates: Requirements 5.5**
 * Property 20: Lexicon Fallback Generation
 * For any phrase not found in the Cultural_Lexicon, the Cultural_Analyzer should invoke 
 * Amazon Bedrock to generate context.
 * 
 * NOTE: This test uses mocked Bedrock and DynamoDB services to avoid requiring real AWS resources.
 * For integration testing with real AWS services, use separate integration test files.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { CulturalAnalysisService, DetectedProverb } from './cultural-analysis.service';
import { BedrockService } from './bedrock.service';
import { LexiconService, CulturalContext } from './lexicon.service';
import { DynamoDBService } from './dynamodb.service';

// Mock storage for simulating empty lexicon
const mockLexiconStorage = new Map<string, any>();

// Mock DynamoDB Client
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
          mockLexiconStorage.set(key, command.input.Item);
          return {};
        }
        
        if (commandName === 'GetItemCommand') {
          const key = JSON.stringify({
            PK: command.input.Key.PK.S,
            SK: command.input.Key.SK.S,
          });
          const item = mockLexiconStorage.get(key);
          return item ? { Item: item } : {};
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

// Mock Bedrock Runtime Client
vi.mock('@aws-sdk/client-bedrock-runtime', () => {
  return {
    BedrockRuntimeClient: class MockBedrockRuntimeClient {
      async send() {
        return {
          body: new TextEncoder().encode(JSON.stringify({
            content: [{
              text: JSON.stringify({
                literalTranslation: 'Generated literal translation',
                culturalMeaning: 'Generated cultural meaning from Bedrock',
                usageContext: 'Generated usage context',
                examples: ['Example 1', 'Example 2'],
                category: 'general'
              })
            }]
          }))
        };
      }
    },
    InvokeModelCommand: class InvokeModelCommand {
      constructor(public input: any) {}
    },
    ThrottlingException: class ThrottlingException extends Error {},
    ModelTimeoutException: class ModelTimeoutException extends Error {},
  };
});

describe('Property-Based Tests: Lexicon Fallback Generation', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let bedrockService: BedrockService;
  let lexiconService: LexiconService;
  let dynamoDBService: DynamoDBService;

  beforeEach(() => {
    // Clear mock storage before each test to ensure empty lexicon
    mockLexiconStorage.clear();
    
    // Initialize services
    dynamoDBService = new DynamoDBService();
    bedrockService = new BedrockService();
    lexiconService = new LexiconService(dynamoDBService);
    culturalAnalysisService = new CulturalAnalysisService(bedrockService, lexiconService);
  });

  /**
   * Property 20: Lexicon Fallback Generation
   * **Validates: Requirements 5.5**
   * 
   * For any phrase not found in the Cultural_Lexicon, the Cultural_Analyzer should invoke 
   * Amazon Bedrock to generate context.
   */
  it('Property 20: Lexicon Fallback Generation - phrases not in lexicon trigger Bedrock generation', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate arbitrary proverbs/phrases that won't be in the empty lexicon
        fc.record({
          phrase: fc.string({ minLength: 5, maxLength: 100 }),
          type: fc.constantFrom('PROVERB', 'IDIOM', 'CUSTOM') as fc.Arbitrary<'PROVERB' | 'IDIOM' | 'CUSTOM'>,
          position: fc.record({
            start: fc.nat({ max: 100 }),
            end: fc.nat({ max: 200 }),
          }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
        }),
        async (testData) => {
          // Skip if source and target languages are the same
          if (testData.sourceLanguage === testData.targetLanguage) {
            return true;
          }

          // Ensure position.end > position.start
          if (testData.position.end <= testData.position.start) {
            testData.position.end = testData.position.start + 10;
          }

          const detectedProverb: DetectedProverb = {
            phrase: testData.phrase,
            type: testData.type,
            position: testData.position,
          };

          const reasoningSteps: any[] = [];

          try {
            // Spy on BedrockService to verify it's called
            const bedrockSpy = vi.spyOn(bedrockService, 'invokeModel');

            // Call retrieveCulturalContext which should trigger fallback to Bedrock
            const culturalCards = await culturalAnalysisService.retrieveCulturalContext(
              [detectedProverb],
              testData.sourceLanguage,
              testData.targetLanguage,
              reasoningSteps
            );

            // Verify Bedrock was invoked (fallback occurred)
            expect(bedrockSpy).toHaveBeenCalled();

            // Verify a cultural card was generated
            expect(culturalCards).toHaveLength(1);
            expect(culturalCards[0].phrase).toBe(testData.phrase);
            expect(culturalCards[0].type).toBe(testData.type);

            // Verify reasoning steps include GENERATE_CONTEXT action
            const generateContextStep = reasoningSteps.find(
              step => step.action === 'GENERATE_CONTEXT'
            );
            expect(generateContextStep).toBeDefined();
            expect(generateContextStep?.input.phrase).toBe(testData.phrase);

            // Verify the generated context was stored in the lexicon for future use
            const storedContext = await lexiconService.getContext(
              testData.phrase,
              testData.sourceLanguage,
              testData.targetLanguage
            );
            expect(storedContext).not.toBeNull();
            expect(storedContext?.phrase.toLowerCase().trim().replace(/\s+/g, ' ')).toBe(
              testData.phrase.toLowerCase().trim().replace(/\s+/g, ' ')
            );

            bedrockSpy.mockRestore();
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
   * Property 20 (Negative Case): Lexicon Hit - No Bedrock Invocation
   * 
   * For any phrase that IS found in the Cultural_Lexicon, the Cultural_Analyzer should NOT 
   * invoke Amazon Bedrock (it should use the cached context instead).
   */
  it('Property 20 (Negative): Phrases found in lexicon do NOT trigger Bedrock generation', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          phrase: fc.string({ minLength: 5, maxLength: 100 }),
          type: fc.constantFrom('PROVERB', 'IDIOM', 'CUSTOM') as fc.Arbitrary<'PROVERB' | 'IDIOM' | 'CUSTOM'>,
          position: fc.record({
            start: fc.nat({ max: 100 }),
            end: fc.nat({ max: 200 }),
          }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
        }),
        async (testData) => {
          // Skip if source and target languages are the same
          if (testData.sourceLanguage === testData.targetLanguage) {
            return true;
          }

          // Ensure position.end > position.start
          if (testData.position.end <= testData.position.start) {
            testData.position.end = testData.position.start + 10;
          }

          // Pre-populate the lexicon with this phrase
          const preExistingContext: CulturalContext = {
            phrase: testData.phrase,
            sourceLanguage: testData.sourceLanguage,
            targetLanguage: testData.targetLanguage,
            literalTranslation: 'Pre-existing literal translation',
            culturalMeaning: 'Pre-existing cultural meaning',
            usageContext: 'Pre-existing usage context',
            examples: ['Pre-existing example'],
            type: testData.type,
            category: 'test',
            confidence: 0.95,
          };

          await lexiconService.storeContext(preExistingContext);

          const detectedProverb: DetectedProverb = {
            phrase: testData.phrase,
            type: testData.type,
            position: testData.position,
          };

          const reasoningSteps: any[] = [];

          try {
            // Spy on BedrockService to verify it's NOT called
            const bedrockSpy = vi.spyOn(bedrockService, 'invokeModel');

            // Call retrieveCulturalContext which should use cached context
            const culturalCards = await culturalAnalysisService.retrieveCulturalContext(
              [detectedProverb],
              testData.sourceLanguage,
              testData.targetLanguage,
              reasoningSteps
            );

            // Verify Bedrock was NOT invoked (used cached context)
            expect(bedrockSpy).not.toHaveBeenCalled();

            // Verify a cultural card was generated from cached context
            expect(culturalCards).toHaveLength(1);
            expect(culturalCards[0].phrase).toBe(testData.phrase);
            expect(culturalCards[0].culturalMeaning).toBe('Pre-existing cultural meaning');

            // Verify reasoning steps include RETRIEVE_CONTEXT action (not GENERATE_CONTEXT)
            const retrieveContextStep = reasoningSteps.find(
              step => step.action === 'RETRIEVE_CONTEXT'
            );
            expect(retrieveContextStep).toBeDefined();
            expect(retrieveContextStep?.confidence).toBe(0.95);

            // Verify no GENERATE_CONTEXT action occurred
            const generateContextStep = reasoningSteps.find(
              step => step.action === 'GENERATE_CONTEXT'
            );
            expect(generateContextStep).toBeUndefined();

            bedrockSpy.mockRestore();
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
