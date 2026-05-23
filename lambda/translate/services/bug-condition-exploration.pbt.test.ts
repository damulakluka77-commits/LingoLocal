/**
 * Bug Condition Exploration Test - Translation Service Unavailable
 * Task 1: Write bug condition exploration test (BEFORE implementing fix)
 * 
 * **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * **DO NOT attempt to fix the test or the code when it fails**
 * **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 2.1, 2.2, 2.3**
 * 
 * Property 1: Bug Condition - Translation Service Unavailable
 * For any translation request where the text is valid, source and target languages are specified,
 * the System should successfully complete the translation within 10 seconds and return translatedText
 * (not NULL or ERROR), with a maximum of 3 retry attempts at the frontend level.
 * 
 * EXPECTED OUTCOME ON UNFIXED CODE:
 * - Test FAILS (this is correct - it proves the bug exists)
 * - Counterexamples demonstrate:
 *   - Bedrock invocation errors (AccessDeniedException, ResourceNotFoundException)
 *   - Region mismatch between services
 *   - Missing environment variables
 *   - Lambda timeout after 30 seconds
 *   - Translation requests taking over 60 seconds
 *   - NULL or ERROR responses instead of translatedText
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { TranslationService } from './translation.service';
import { DynamoDBService } from './dynamodb.service';
import { BedrockService } from './bedrock.service';

// Track retry attempts across all layers
let totalRetryAttempts = 0;
let bedrockInvocationErrors: Error[] = [];
let executionTimes: number[] = [];

// Mock DynamoDB to avoid requiring real AWS resources
vi.mock('@aws-sdk/client-dynamodb', () => {
  return {
    DynamoDBClient: class MockDynamoDBClient {
      constructor(config: any) {
        // Log the region configuration for diagnostic purposes
        console.log('[DIAGNOSTIC] DynamoDB Client Region:', config?.region || 'not set');
      }
      
      async send(command: any) {
        // Mock successful DynamoDB operations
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

// Mock Bedrock to capture actual invocation attempts and errors
vi.mock('@aws-sdk/client-bedrock-runtime', () => {
  return {
    BedrockRuntimeClient: class MockBedrockRuntimeClient {
      constructor(config: any) {
        // Log the region configuration for diagnostic purposes
        console.log('[DIAGNOSTIC] Bedrock Client Region:', config?.region || 'not set');
        console.log('[DIAGNOSTIC] AWS_REGION env var:', process.env.AWS_REGION || 'not set');
      }
      
      async send(command: any) {
        totalRetryAttempts++;
        
        const commandName = command.constructor.name;
        
        if (commandName === 'InvokeModelCommand') {
          const modelId = command.input.modelId;
          console.log('[DIAGNOSTIC] Bedrock Model ID:', modelId);
          
          // Simulate the actual bug: hardcoded inference profile ARN that may not be accessible
          // This will help surface the root cause
          if (modelId.includes('inference-profile')) {
            const error = new Error('AccessDeniedException: User is not authorized to perform: bedrock:InvokeModel on the requested resource');
            error.name = 'AccessDeniedException';
            bedrockInvocationErrors.push(error);
            throw error;
          }
          
          // If using a standard model ID, simulate success
          const body = JSON.parse(command.input.body);
          const prompt = body.messages[0].content;
          
          const responseBody = {
            content: [
              {
                text: `Translated: ${prompt.substring(0, 50)}`,
              },
            ],
          };
          
          return {
            body: new TextEncoder().encode(JSON.stringify(responseBody)),
          };
        }
        
        return {};
      }
    },
    InvokeModelCommand: class InvokeModelCommand {
      constructor(public input: any) {}
    },
    ThrottlingException: class ThrottlingException extends Error {
      constructor(message: string) {
        super(message);
        this.name = 'ThrottlingException';
      }
    },
    ModelTimeoutException: class ModelTimeoutException extends Error {
      constructor(message: string) {
        super(message);
        this.name = 'ModelTimeoutException';
      }
    },
  };
});

describe('Bug Condition Exploration: Translation Service Unavailable', () => {
  let translationService: TranslationService;
  let dynamoDBService: DynamoDBService;
  let bedrockService: BedrockService;

  beforeEach(() => {
    // Reset diagnostic tracking
    totalRetryAttempts = 0;
    bedrockInvocationErrors = [];
    executionTimes = [];
    
    // Initialize services
    dynamoDBService = new DynamoDBService();
    bedrockService = new BedrockService();
    translationService = new TranslationService(dynamoDBService, bedrockService);
  });

  /**
   * Property 1: Bug Condition - Translation Requests Complete Successfully
   * **Validates: Requirements 2.1, 2.2, 2.3**
   * 
   * For any translation request where the text is valid, source and target languages are specified,
   * the System should successfully complete the translation within 10 seconds and return translatedText.
   * 
   * EXPECTED OUTCOME ON UNFIXED CODE: Test FAILS
   * - Translation takes over 60 seconds (not 5-10 seconds)
   * - translatedText is NULL or ERROR (not a valid string)
   * - Bedrock invocation fails with AccessDeniedException or ResourceNotFoundException
   */
  it('Property 1: Translation requests complete successfully within 10 seconds', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate test cases with various language pairs and text inputs
        fc.record({
          text: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('English', 'Spanish', 'French', 'Yoruba', 'Hausa'),
          targetLanguage: fc.constantFrom('English', 'Spanish', 'French', 'Yoruba', 'Hausa'),
        }).filter(data => data.sourceLanguage !== data.targetLanguage),
        async (testData) => {
          const startTime = Date.now();
          
          try {
            // Attempt translation
            const translation = await translationService.translate(
              testData.text,
              testData.sourceLanguage,
              testData.targetLanguage
            );
            
            const executionTime = Date.now() - startTime;
            executionTimes.push(executionTime);
            
            // ASSERTION 1: Translation completes within 10 seconds (not 60+ seconds)
            // EXPECTED TO FAIL ON UNFIXED CODE: Will take over 60 seconds or timeout
            expect(executionTime).toBeLessThan(10000); // 10 seconds
            
            // ASSERTION 2: translatedText is returned (not NULL or ERROR)
            // EXPECTED TO FAIL ON UNFIXED CODE: Will be NULL or throw error
            expect(translation).toBeDefined();
            expect(translation.translatedText).toBeDefined();
            expect(typeof translation.translatedText).toBe('string');
            expect(translation.translatedText.length).toBeGreaterThan(0);
            
            // ASSERTION 3: Translation has valid structure
            expect(translation.id).toBeDefined();
            expect(translation.originalText).toBe(testData.text);
            expect(translation.sourceLanguage).toBe(testData.sourceLanguage);
            expect(translation.targetLanguage).toBe(testData.targetLanguage);
            expect(translation.timestamp).toBeGreaterThan(0);
            
            return true;
          } catch (error) {
            const executionTime = Date.now() - startTime;
            executionTimes.push(executionTime);
            
            // Log the error for diagnostic purposes
            console.error('[COUNTEREXAMPLE] Translation failed:', {
              error: error instanceof Error ? error.message : String(error),
              errorName: error instanceof Error ? error.name : 'Unknown',
              executionTime,
              testData,
              totalRetryAttempts,
              bedrockInvocationErrors: bedrockInvocationErrors.map(e => ({
                name: e.name,
                message: e.message,
              })),
            });
            
            // EXPECTED TO FAIL ON UNFIXED CODE
            // This will surface counterexamples demonstrating the bug
            throw error;
          }
        }
      ),
      { numRuns: 5, verbose: true } // Run 5 test cases to surface counterexamples (reduced for faster execution)
    );
  }, 60000); // 1 minute timeout

  /**
   * Property 1a: Bedrock Service Configuration Validation
   * **Validates: Requirements 2.1, 2.3**
   * 
   * Verify that Bedrock service is configured correctly with accessible model ARN and proper region.
   * 
   * EXPECTED OUTCOME ON UNFIXED CODE: Test FAILS
   * - Bedrock invocation fails with AccessDeniedException
   * - Model ARN is inaccessible (inference profile ARN issue)
   * - Region mismatch between services
   */
  it('Property 1a: Bedrock service configuration is valid', async () => {
    const testPrompt = 'Translate "Hello" to Spanish';
    const startTime = Date.now();
    
    try {
      // Attempt to invoke Bedrock directly
      const response = await bedrockService.invokeModel(testPrompt);
      
      const executionTime = Date.now() - startTime;
      
      // ASSERTION: Bedrock invocation succeeds
      // EXPECTED TO FAIL ON UNFIXED CODE: Will throw AccessDeniedException
      expect(response).toBeDefined();
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
      expect(executionTime).toBeLessThan(10000);
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      
      // Log diagnostic information about the failure
      console.error('[COUNTEREXAMPLE] Bedrock invocation failed:', {
        error: error instanceof Error ? error.message : String(error),
        errorName: error instanceof Error ? error.name : 'Unknown',
        executionTime,
        totalRetryAttempts,
        bedrockInvocationErrors: bedrockInvocationErrors.map(e => ({
          name: e.name,
          message: e.message,
        })),
      });
      
      // EXPECTED TO FAIL ON UNFIXED CODE
      // This will surface the root cause (AccessDeniedException, ResourceNotFoundException, etc.)
      throw error;
    }
  }, 60000);

  /**
   * Property 1b: Environment Variable Validation
   * **Validates: Requirements 2.1, 2.3**
   * 
   * Verify that required environment variables are set correctly.
   * 
   * EXPECTED OUTCOME ON UNFIXED CODE: May reveal missing or incorrect environment variables
   */
  it('Property 1b: Environment variables are configured correctly', () => {
    // Check AWS_REGION
    const awsRegion = process.env.AWS_REGION;
    console.log('[DIAGNOSTIC] AWS_REGION:', awsRegion || 'NOT SET');
    
    // Check TRANSLATIONS_TABLE_NAME
    const translationsTable = process.env.TRANSLATIONS_TABLE_NAME;
    console.log('[DIAGNOSTIC] TRANSLATIONS_TABLE_NAME:', translationsTable || 'NOT SET');
    
    // Check TRANSLATIONS_TABLE (alternative name)
    const translationsTableAlt = process.env.TRANSLATIONS_TABLE;
    console.log('[DIAGNOSTIC] TRANSLATIONS_TABLE:', translationsTableAlt || 'NOT SET');
    
    // ASSERTION: AWS_REGION should be set
    // EXPECTED TO FAIL ON UNFIXED CODE: May not be set, causing services to use different fallback regions
    expect(awsRegion).toBeDefined();
    expect(awsRegion).not.toBe('');
    
    // ASSERTION: Translation table name should be set
    // EXPECTED TO FAIL ON UNFIXED CODE: May have naming inconsistency
    const hasTableName = translationsTable || translationsTableAlt;
    expect(hasTableName).toBeDefined();
    expect(hasTableName).not.toBe('');
  });

  /**
   * Property 1c: Retry Count Validation
   * **Validates: Requirements 2.2**
   * 
   * Verify that total retry attempts do not exceed 3 (no cascading retry logic).
   * 
   * EXPECTED OUTCOME ON UNFIXED CODE: Test FAILS
   * - Total retry attempts exceed 3 (observed 12-15 attempts)
   * - Cascading retry logic across multiple layers
   */
  it('Property 1c: Retry attempts do not exceed 3', async () => {
    const testText = 'Hello world';
    const sourceLanguage = 'English';
    const targetLanguage = 'Spanish';
    
    // Reset retry counter
    totalRetryAttempts = 0;
    
    try {
      await translationService.translate(testText, sourceLanguage, targetLanguage);
      
      // ASSERTION: Total retry attempts should not exceed 3
      // EXPECTED TO FAIL ON UNFIXED CODE: Will show 12-15 attempts (3 × 3 × 3 cascading retries)
      console.log('[DIAGNOSTIC] Total retry attempts:', totalRetryAttempts);
      expect(totalRetryAttempts).toBeLessThanOrEqual(3);
      
    } catch (error) {
      // Even if translation fails, retry count should not exceed 3
      console.error('[COUNTEREXAMPLE] Retry count exceeded:', {
        totalRetryAttempts,
        error: error instanceof Error ? error.message : String(error),
      });
      
      // EXPECTED TO FAIL ON UNFIXED CODE
      expect(totalRetryAttempts).toBeLessThanOrEqual(3);
    }
  }, 60000);
});
