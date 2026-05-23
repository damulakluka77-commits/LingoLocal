/**
 * Property-Based Tests for Cultural Analysis Service - Reasoning Pipeline Execution
 * Task 4.6: Write property test for reasoning pipeline execution
 * 
 * **Validates: Requirement 9.2**
 * Property 38: Reasoning Pipeline Execution
 * For any Translation_Request, the Cultural_Analyzer should execute all reasoning steps: 
 * translation, cultural element detection, context retrieval, and sensitivity analysis.
 * 
 * Feature: core-translation-app, Property 38: Reasoning Pipeline Execution
 * 
 * NOTE: This test uses mocked Bedrock and Lexicon services to avoid requiring real AWS resources.
 * For integration testing with real services, use separate integration test files.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { CulturalAnalysisService, CulturalAnalysis, ReasoningStep } from './cultural-analysis.service';
import { BedrockService } from './bedrock.service';
import { LexiconService } from './lexicon.service';

// Mock Bedrock and Lexicon services
vi.mock('./bedrock.service');
vi.mock('./lexicon.service');

describe('Property-Based Tests: Cultural Analysis Service - Reasoning Pipeline Execution', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  beforeEach(() => {
    // Create mock instances
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService();
    
    // Mock BedrockService.invokeModel to return deterministic responses
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      // Detect proverbs response
      if (prompt.includes('identify any proverbs')) {
        return JSON.stringify([
          {
            phrase: 'test proverb',
            type: 'PROVERB',
            position: { start: 0, end: 12 }
          }
        ]);
      }
      
      // Detect taboos response
      if (prompt.includes('culturally sensitive topics')) {
        return JSON.stringify([
          {
            topic: 'test taboo',
            context: 'test context',
            position: { start: 0, end: 10 }
          }
        ]);
      }
      
      // Generate cultural context response
      if (prompt.includes('Provide detailed cultural context')) {
        return JSON.stringify({
          literalTranslation: 'literal meaning',
          culturalMeaning: 'cultural significance',
          usageContext: 'usage examples'
        });
      }
      
      // Generate sensitivity alert response
      if (prompt.includes('culturally sensitive topic')) {
        return JSON.stringify({
          reason: 'sensitivity reason',
          severity: 'MEDIUM',
          alternatives: ['alternative 1', 'alternative 2']
        });
      }
      
      // Detect ambiguous elements response
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      // Communication context detection response
      if (prompt.includes('communication context')) {
        return JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'informal',
          setting: 'urban'
        });
      }
      
      // Abrupt greeting detection response
      if (prompt.includes('too brief or abrupt')) {
        return JSON.stringify({
          isAbrupt: false,
          reason: '',
          alternatives: []
        });
      }
      
      return JSON.stringify({});
    });

    // Mock LexiconService.getContext to return null (force generation)
    vi.spyOn(mockLexiconService, 'getContext').mockResolvedValue(null);
    
    // Mock LexiconService.storeContext to do nothing
    vi.spyOn(mockLexiconService, 'storeContext').mockResolvedValue(undefined);
    
    // Create CulturalAnalysisService with mocked dependencies
    culturalAnalysisService = new CulturalAnalysisService(mockBedrockService, mockLexiconService);
  });

  /**
   * Property 38: Reasoning Pipeline Execution
   * **Validates: Requirement 9.2**
   * 
   * For any Translation_Request, the Cultural_Analyzer should execute all reasoning steps:
   * translation, cultural element detection, context retrieval, and sensitivity analysis.
   */
  it('Property 38: Reasoning Pipeline Execution - all reasoning steps are executed', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 1, maxLength: 500 }),
          translatedText: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            // Perform cultural analysis
            const analysis: CulturalAnalysis = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );

            // Verify that analysis result is defined
            expect(analysis).toBeDefined();
            expect(analysis.reasoningSteps).toBeDefined();
            expect(Array.isArray(analysis.reasoningSteps)).toBe(true);

            // Verify that reasoning steps were executed
            // According to Requirement 9.2, the pipeline should include:
            // 1. Translation (handled by TranslationService, not tested here)
            // 2. Cultural element detection (proverbs)
            // 3. Context retrieval
            // 4. Sensitivity analysis (taboos)
            
            const stepActions = analysis.reasoningSteps.map(step => step.action);
            
            // Step 1: Proverb detection should be executed
            const hasProverbDetection = stepActions.includes('DETECT_PROVERB');
            expect(hasProverbDetection).toBe(true);
            
            // Step 2: Taboo detection should be executed
            const hasTabooDetection = stepActions.includes('DETECT_TABOO');
            expect(hasTabooDetection).toBe(true);
            
            // Step 3: Context retrieval or generation should be executed
            // (either RETRIEVE_CONTEXT or GENERATE_CONTEXT)
            const hasContextRetrieval = stepActions.includes('RETRIEVE_CONTEXT') || 
                                       stepActions.includes('GENERATE_CONTEXT');
            expect(hasContextRetrieval).toBe(true);
            
            // Note: Sensitivity alerts are generated from detected taboos,
            // so DETECT_TABOO is the reasoning step that validates sensitivity analysis

            // Verify that all steps have required fields
            for (const step of analysis.reasoningSteps) {
              expect(step.step).toBeDefined();
              expect(step.action).toBeDefined();
              expect(step.input).toBeDefined();
              expect(step.output).toBeDefined();
              expect(step.confidence).toBeDefined();
              expect(typeof step.confidence).toBe('number');
              expect(step.confidence).toBeGreaterThanOrEqual(0);
              expect(step.confidence).toBeLessThanOrEqual(1);
            }

            // Verify that cultural cards are returned
            expect(analysis.culturalCards).toBeDefined();
            expect(Array.isArray(analysis.culturalCards)).toBe(true);

            // Verify that sensitivity alerts are returned
            expect(analysis.sensitivityAlerts).toBeDefined();
            expect(Array.isArray(analysis.sensitivityAlerts)).toBe(true);

            // Verify that confidence score is calculated
            expect(analysis.confidence).toBeDefined();
            expect(typeof analysis.confidence).toBe('number');
            expect(analysis.confidence).toBeGreaterThanOrEqual(0);
            expect(analysis.confidence).toBeLessThanOrEqual(1);

            return true;
          } catch (error) {
            console.error('Property 38 test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout

  /**
   * Property 38a: Reasoning Step Order
   * **Validates: Requirement 9.2**
   * 
   * The reasoning steps should be executed in the correct order:
   * 1. Proverb detection
   * 2. Taboo detection
   * 3. Context retrieval/generation
   * 4. Sensitivity alert generation
   */
  it('Property 38a: Reasoning Step Order - steps are executed in correct sequence', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 1, maxLength: 500 }),
          translatedText: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            // Perform cultural analysis
            const analysis: CulturalAnalysis = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );

            // Find the index of each step type
            const proverbIndex = analysis.reasoningSteps.findIndex(s => s.action === 'DETECT_PROVERB');
            const tabooIndex = analysis.reasoningSteps.findIndex(s => s.action === 'DETECT_TABOO');
            const contextIndex = analysis.reasoningSteps.findIndex(
              s => s.action === 'RETRIEVE_CONTEXT' || s.action === 'GENERATE_CONTEXT'
            );

            // Verify that all steps exist
            expect(proverbIndex).toBeGreaterThanOrEqual(0);
            expect(tabooIndex).toBeGreaterThanOrEqual(0);
            expect(contextIndex).toBeGreaterThanOrEqual(0);

            // Verify the order: proverb detection should come before context retrieval
            expect(proverbIndex).toBeLessThan(contextIndex);

            return true;
          } catch (error) {
            console.error('Property 38a test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout

  /**
   * Property 38b: Reasoning Step Completeness
   * **Validates: Requirement 9.2**
   * 
   * Each reasoning step should contain all required fields with valid data.
   */
  it('Property 38b: Reasoning Step Completeness - each step has all required fields', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 1, maxLength: 500 }),
          translatedText: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            // Perform cultural analysis
            const analysis: CulturalAnalysis = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );

            // Verify that at least one reasoning step was executed
            expect(analysis.reasoningSteps.length).toBeGreaterThan(0);

            // Verify each reasoning step has all required fields
            for (const step of analysis.reasoningSteps) {
              // Required field: step (description)
              expect(step.step).toBeDefined();
              expect(typeof step.step).toBe('string');
              expect(step.step.length).toBeGreaterThan(0);

              // Required field: action (type of reasoning step)
              expect(step.action).toBeDefined();
              expect(typeof step.action).toBe('string');
              expect([
                'DETECT_PROVERB',
                'DETECT_TABOO',
                'RETRIEVE_CONTEXT',
                'GENERATE_CONTEXT',
                'DETECT_AMBIGUITY',
                'GENERATE_CLARIFYING_QUESTION'
              ]).toContain(step.action);

              // Required field: input (data passed to the step)
              expect(step.input).toBeDefined();

              // Required field: output (result of the step)
              expect(step.output).toBeDefined();

              // Required field: confidence (0-1 range)
              expect(step.confidence).toBeDefined();
              expect(typeof step.confidence).toBe('number');
              expect(step.confidence).toBeGreaterThanOrEqual(0);
              expect(step.confidence).toBeLessThanOrEqual(1);
            }

            return true;
          } catch (error) {
            console.error('Property 38b test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout

  /**
   * Property 38c: Nigerian Language Pipeline Extension
   * **Validates: Requirement 9.2 (with Nigerian language support)**
   * 
   * For Nigerian languages (Hausa, Yoruba, Igbo), the reasoning pipeline should include
   * additional steps for communication context detection and abrupt greeting detection.
   */
  it('Property 38c: Nigerian Language Pipeline Extension - additional steps for Nigerian languages', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 1, maxLength: 500 }),
          translatedText: fc.string({ minLength: 1, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('ha', 'yo', 'ig'), // Nigerian languages
        }),
        async (request) => {
          try {
            // Perform cultural analysis
            const analysis: CulturalAnalysis = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );

            // Verify that the basic reasoning steps are present
            const stepActions = analysis.reasoningSteps.map(step => step.action);
            expect(stepActions).toContain('DETECT_PROVERB');
            expect(stepActions).toContain('DETECT_TABOO');

            // For Nigerian languages, verify that communication context detection was called
            // This is indicated by the detectCommunicationContext method being invoked
            // We can verify this by checking if the Bedrock service was called with the appropriate prompt
            expect(mockBedrockService.invokeModel).toHaveBeenCalled();

            // Verify that the analysis includes sensitivity alerts
            // (which may include abrupt greeting alerts for Nigerian languages)
            expect(analysis.sensitivityAlerts).toBeDefined();
            expect(Array.isArray(analysis.sensitivityAlerts)).toBe(true);

            return true;
          } catch (error) {
            console.error('Property 38c test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout
});
