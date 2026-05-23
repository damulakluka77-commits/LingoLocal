/**
 * Property-Based Tests for Cultural Analysis Service - Cultural Element Detection and Taboo Detection
 * Task 4.5: Write property test for cultural element detection
 * 
 * **Validates: Requirements 2.2, 2.3**
 * Property 2: Cultural Element Detection
 * For any text containing proverbs or idioms, the Cultural_Analyzer should identify 
 * and flag these elements for context retrieval.
 * 
 * Property 3: Taboo Detection
 * For any translated text, the Cultural_Analyzer should identify culturally sensitive 
 * topics relevant to the target language culture.
 * 
 * Feature: core-translation-app, Property 2: Cultural Element Detection
 * Feature: core-translation-app, Property 3: Taboo Detection
 * 
 * NOTE: This test uses mocked BedrockService to avoid requiring real AWS resources.
 * For integration testing with real Bedrock, use separate integration test files.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { CulturalAnalysisService } from './cultural-analysis.service';
import { BedrockService } from './bedrock.service';
import { LexiconService } from './lexicon.service';

// Mock Bedrock and Lexicon services
vi.mock('./bedrock.service');
vi.mock('./lexicon.service');

describe('Property-Based Tests: Cultural Analysis Service - Cultural Element Detection', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  beforeEach(() => {
    // Create mock instances
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService();
    
    // Mock LexiconService.getContext to return null (force generation via Bedrock)
    vi.spyOn(mockLexiconService, 'getContext').mockResolvedValue(null);
    vi.spyOn(mockLexiconService, 'storeContext').mockResolvedValue(undefined);
    
    // Create CulturalAnalysisService with mocked dependencies
    culturalAnalysisService = new CulturalAnalysisService(
      mockBedrockService,
      mockLexiconService
    );
  });

  /**
   * Property 2: Cultural Element Detection
   * **Validates: Requirements 2.2**
   * 
   * For any text containing proverbs or idioms, the Cultural_Analyzer should identify 
   * and flag these elements for context retrieval.
   */
  it('Property 2: Cultural Element Detection - proverbs and idioms are detected and flagged', async () => {
    // Mock BedrockService to return detected proverbs
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      // Detect proverbs request
      if (prompt.includes('identify any proverbs, idioms')) {
        return JSON.stringify([
          {
            phrase: 'break a leg',
            type: 'IDIOM',
            position: { start: 0, end: 11 }
          }
        ]);
      }
      
      // Detect taboos request
      if (prompt.includes('culturally sensitive topics')) {
        return JSON.stringify([]);
      }
      
      // Generate cultural context request
      if (prompt.includes('Provide detailed cultural context')) {
        return JSON.stringify({
          literalTranslation: 'to break a leg',
          culturalMeaning: 'A theatrical idiom wishing someone good luck',
          usageContext: 'Used before performances',
          examples: ['Break a leg at your audition!'],
          category: 'entertainment'
        });
      }
      
      // Detect ambiguity request
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      return JSON.stringify({});
    });

    await fc.assert(
      fc.asyncProperty(
        // Generate arbitrary text inputs with various languages
        fc.record({
          originalText: fc.string({ minLength: 10, maxLength: 500 }),
          translatedText: fc.string({ minLength: 10, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            // Call the analyze method
            const result = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify the result structure
            expect(result).toBeDefined();
            expect(result.culturalCards).toBeDefined();
            expect(Array.isArray(result.culturalCards)).toBe(true);
            expect(result.sensitivityAlerts).toBeDefined();
            expect(Array.isArray(result.sensitivityAlerts)).toBe(true);
            expect(result.reasoningSteps).toBeDefined();
            expect(Array.isArray(result.reasoningSteps)).toBe(true);
            
            // Verify that detectProverbs was called (reasoning step exists)
            const proverbDetectionStep = result.reasoningSteps.find(
              step => step.action === 'DETECT_PROVERB'
            );
            expect(proverbDetectionStep).toBeDefined();
            
            // If proverbs were detected, verify cultural cards were created
            if (result.culturalCards.length > 0) {
              for (const card of result.culturalCards) {
                // Verify card structure (Requirement 2.2: flag elements for context retrieval)
                expect(card.id).toBeDefined();
                expect(typeof card.id).toBe('string');
                expect(card.phrase).toBeDefined();
                expect(typeof card.phrase).toBe('string');
                expect(card.literalTranslation).toBeDefined();
                expect(card.culturalMeaning).toBeDefined();
                expect(card.usageContext).toBeDefined();
                expect(card.type).toBeDefined();
                expect(['PROVERB', 'IDIOM', 'CUSTOM']).toContain(card.type);
                expect(card.position).toBeDefined();
                expect(typeof card.position.start).toBe('number');
                expect(typeof card.position.end).toBe('number');
                expect(card.position.start).toBeGreaterThanOrEqual(0);
                expect(card.position.end).toBeGreaterThan(card.position.start);
              }
              
              // Verify context retrieval was attempted (RETRIEVE_CONTEXT or GENERATE_CONTEXT)
              const contextRetrievalSteps = result.reasoningSteps.filter(
                step => step.action === 'RETRIEVE_CONTEXT' || step.action === 'GENERATE_CONTEXT'
              );
              expect(contextRetrievalSteps.length).toBeGreaterThan(0);
            }
            
            // Verify confidence score is present
            expect(result.confidence).toBeDefined();
            expect(typeof result.confidence).toBe('number');
            expect(result.confidence).toBeGreaterThanOrEqual(0);
            expect(result.confidence).toBeLessThanOrEqual(1);
            
            return true;
          } catch (error) {
            console.error('Property 2 test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000); // 30 second timeout

  /**
   * Property 2a: Proverb detection triggers context retrieval
   * **Validates: Requirements 2.2, 2.4**
   * 
   * When proverbs are detected, the system should attempt to retrieve or generate cultural context.
   */
  it('Property 2a: Proverb detection triggers context retrieval from lexicon or generation', async () => {
    // Mock BedrockService to return detected proverbs
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      if (prompt.includes('identify any proverbs, idioms')) {
        return JSON.stringify([
          {
            phrase: 'test proverb',
            type: 'PROVERB',
            position: { start: 0, end: 12 }
          }
        ]);
      }
      
      if (prompt.includes('culturally sensitive topics')) {
        return JSON.stringify([]);
      }
      
      if (prompt.includes('Provide detailed cultural context')) {
        return JSON.stringify({
          literalTranslation: 'test literal',
          culturalMeaning: 'test meaning',
          usageContext: 'test usage',
          examples: ['example 1'],
          category: 'test'
        });
      }
      
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      return JSON.stringify({});
    });

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 10, maxLength: 200 }),
          translatedText: fc.string({ minLength: 10, maxLength: 200 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            const result = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify proverb detection occurred
            const proverbStep = result.reasoningSteps.find(
              step => step.action === 'DETECT_PROVERB'
            );
            expect(proverbStep).toBeDefined();
            
            // Verify context retrieval was attempted
            // Should have either RETRIEVE_CONTEXT or GENERATE_CONTEXT step
            const contextSteps = result.reasoningSteps.filter(
              step => step.action === 'RETRIEVE_CONTEXT' || step.action === 'GENERATE_CONTEXT'
            );
            
            // If proverbs were detected, context retrieval should have been attempted
            if (result.culturalCards.length > 0) {
              expect(contextSteps.length).toBeGreaterThan(0);
              
              // Verify lexicon service was called to try retrieval first
              expect(mockLexiconService.getContext).toHaveBeenCalled();
            }
            
            return true;
          } catch (error) {
            console.error('Property 2a test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 2b: Multiple cultural elements are all detected
   * **Validates: Requirements 2.2**
   * 
   * When text contains multiple proverbs or idioms, all should be detected and flagged.
   */
  it('Property 2b: Multiple cultural elements are all detected and flagged', async () => {
    // Mock BedrockService to return multiple detected proverbs
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      if (prompt.includes('identify any proverbs, idioms')) {
        return JSON.stringify([
          {
            phrase: 'first idiom',
            type: 'IDIOM',
            position: { start: 0, end: 11 }
          },
          {
            phrase: 'second proverb',
            type: 'PROVERB',
            position: { start: 20, end: 34 }
          },
          {
            phrase: 'third custom',
            type: 'CUSTOM',
            position: { start: 40, end: 52 }
          }
        ]);
      }
      
      if (prompt.includes('culturally sensitive topics')) {
        return JSON.stringify([]);
      }
      
      if (prompt.includes('Provide detailed cultural context')) {
        return JSON.stringify({
          literalTranslation: 'literal',
          culturalMeaning: 'meaning',
          usageContext: 'usage',
          examples: ['example'],
          category: 'test'
        });
      }
      
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      return JSON.stringify({});
    });

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 50, maxLength: 500 }),
          translatedText: fc.string({ minLength: 50, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            const result = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify multiple cultural cards were created
            expect(result.culturalCards.length).toBe(3);
            
            // Verify all types are represented
            const types = result.culturalCards.map(card => card.type);
            expect(types).toContain('IDIOM');
            expect(types).toContain('PROVERB');
            expect(types).toContain('CUSTOM');
            
            // Verify each card has unique ID
            const ids = result.culturalCards.map(card => card.id);
            const uniqueIds = new Set(ids);
            expect(uniqueIds.size).toBe(3);
            
            return true;
          } catch (error) {
            console.error('Property 2b test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);
});

describe('Property-Based Tests: Cultural Analysis Service - Taboo Detection', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  beforeEach(() => {
    // Create mock instances
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService();
    
    vi.spyOn(mockLexiconService, 'getContext').mockResolvedValue(null);
    vi.spyOn(mockLexiconService, 'storeContext').mockResolvedValue(undefined);
    
    culturalAnalysisService = new CulturalAnalysisService(
      mockBedrockService,
      mockLexiconService
    );
  });

  /**
   * Property 3: Taboo Detection
   * **Validates: Requirements 2.3**
   * 
   * For any translated text, the Cultural_Analyzer should identify culturally sensitive 
   * topics relevant to the target language culture.
   */
  it('Property 3: Taboo Detection - culturally sensitive topics are identified', async () => {
    // Mock BedrockService to return detected taboos
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      if (prompt.includes('identify any proverbs, idioms')) {
        return JSON.stringify([]);
      }
      
      // Detect taboos request
      if (prompt.includes('culturally sensitive topics')) {
        return JSON.stringify([
          {
            topic: 'Religious reference',
            context: 'Direct religious references may be sensitive',
            position: { start: 10, end: 30 }
          }
        ]);
      }
      
      // Generate sensitivity alert request
      if (prompt.includes('culturally sensitive topic')) {
        return JSON.stringify({
          reason: 'This phrase may be offensive because it contains direct religious references',
          severity: 'MEDIUM',
          alternatives: ['Consider a more neutral phrasing', 'Use secular language']
        });
      }
      
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      return JSON.stringify({});
    });

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 10, maxLength: 500 }),
          translatedText: fc.string({ minLength: 10, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'de', 'ha', 'yo', 'ig'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            // Call the analyze method
            const result = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify the result structure
            expect(result).toBeDefined();
            expect(result.sensitivityAlerts).toBeDefined();
            expect(Array.isArray(result.sensitivityAlerts)).toBe(true);
            
            // Verify that detectTaboos was called (reasoning step exists)
            const tabooDetectionStep = result.reasoningSteps.find(
              step => step.action === 'DETECT_TABOO'
            );
            expect(tabooDetectionStep).toBeDefined();
            
            // If taboos were detected, verify sensitivity alerts were created
            if (result.sensitivityAlerts.length > 0) {
              for (const alert of result.sensitivityAlerts) {
                // Verify alert structure (Requirement 2.3: identify sensitive topics)
                expect(alert.id).toBeDefined();
                expect(typeof alert.id).toBe('string');
                expect(alert.topic).toBeDefined();
                expect(typeof alert.topic).toBe('string');
                expect(alert.reason).toBeDefined();
                expect(typeof alert.reason).toBe('string');
                expect(alert.severity).toBeDefined();
                expect(['LOW', 'MEDIUM', 'HIGH']).toContain(alert.severity);
                expect(alert.alternatives).toBeDefined();
                expect(Array.isArray(alert.alternatives)).toBe(true);
                expect(alert.position).toBeDefined();
                expect(typeof alert.position.start).toBe('number');
                expect(typeof alert.position.end).toBe('number');
                expect(alert.position.start).toBeGreaterThanOrEqual(0);
                expect(alert.position.end).toBeGreaterThan(alert.position.start);
              }
            }
            
            return true;
          } catch (error) {
            console.error('Property 3 test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 3a: Taboo detection generates sensitivity alerts
   * **Validates: Requirements 2.3, 2.5**
   * 
   * When taboos are detected, the system should generate sensitivity alerts with appropriate severity.
   */
  it('Property 3a: Taboo detection generates sensitivity alerts with severity levels', async () => {
    // Mock BedrockService to return detected taboos with varying severity
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      if (prompt.includes('identify any proverbs, idioms')) {
        return JSON.stringify([]);
      }
      
      if (prompt.includes('culturally sensitive topics')) {
        return JSON.stringify([
          {
            topic: 'Test taboo',
            context: 'Test context',
            position: { start: 0, end: 10 }
          }
        ]);
      }
      
      if (prompt.includes('culturally sensitive topic')) {
        return JSON.stringify({
          reason: 'Test reason for sensitivity',
          severity: 'HIGH',
          alternatives: ['Alternative 1', 'Alternative 2']
        });
      }
      
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      return JSON.stringify({});
    });

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 10, maxLength: 200 }),
          translatedText: fc.string({ minLength: 10, maxLength: 200 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            const result = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify taboo detection occurred
            const tabooStep = result.reasoningSteps.find(
              step => step.action === 'DETECT_TABOO'
            );
            expect(tabooStep).toBeDefined();
            
            // If taboos were detected, verify alerts were generated
            if (result.sensitivityAlerts.length > 0) {
              // Verify each alert has a valid severity level
              for (const alert of result.sensitivityAlerts) {
                expect(['LOW', 'MEDIUM', 'HIGH']).toContain(alert.severity);
                
                // Verify alert has alternatives (Requirement 2.5)
                expect(alert.alternatives).toBeDefined();
                expect(Array.isArray(alert.alternatives)).toBe(true);
              }
            }
            
            return true;
          } catch (error) {
            console.error('Property 3a test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 3b: Multiple taboos are all detected
   * **Validates: Requirements 2.3**
   * 
   * When text contains multiple culturally sensitive topics, all should be detected.
   */
  it('Property 3b: Multiple taboos are all detected and generate alerts', async () => {
    // Mock BedrockService to return multiple detected taboos
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      if (prompt.includes('identify any proverbs, idioms')) {
        return JSON.stringify([]);
      }
      
      if (prompt.includes('culturally sensitive topics')) {
        return JSON.stringify([
          {
            topic: 'Religious reference',
            context: 'Religious sensitivity',
            position: { start: 0, end: 20 }
          },
          {
            topic: 'Political reference',
            context: 'Political sensitivity',
            position: { start: 25, end: 45 }
          },
          {
            topic: 'Social taboo',
            context: 'Social sensitivity',
            position: { start: 50, end: 70 }
          }
        ]);
      }
      
      if (prompt.includes('culturally sensitive topic')) {
        return JSON.stringify({
          reason: 'Test reason',
          severity: 'MEDIUM',
          alternatives: ['Alternative']
        });
      }
      
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      return JSON.stringify({});
    });

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 70, maxLength: 500 }),
          translatedText: fc.string({ minLength: 70, maxLength: 500 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            const result = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify multiple sensitivity alerts were created
            expect(result.sensitivityAlerts.length).toBe(3);
            
            // Verify all topics are represented
            const topics = result.sensitivityAlerts.map(alert => alert.topic);
            expect(topics).toContain('Religious reference');
            expect(topics).toContain('Political reference');
            expect(topics).toContain('Social taboo');
            
            // Verify each alert has unique ID
            const ids = result.sensitivityAlerts.map(alert => alert.id);
            const uniqueIds = new Set(ids);
            expect(uniqueIds.size).toBe(3);
            
            return true;
          } catch (error) {
            console.error('Property 3b test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);

  /**
   * Property 3c: Taboo detection is language-specific
   * **Validates: Requirements 2.3**
   * 
   * Taboo detection should consider the target language culture when identifying sensitive topics.
   */
  it('Property 3c: Taboo detection considers target language culture', async () => {
    let lastTargetLanguage = '';
    
    // Mock BedrockService to verify target language is passed to detection
    vi.spyOn(mockBedrockService, 'invokeModel').mockImplementation(async (prompt: string) => {
      if (prompt.includes('identify any proverbs, idioms')) {
        return JSON.stringify([]);
      }
      
      if (prompt.includes('culturally sensitive topics')) {
        // Extract target language from prompt
        const langMatch = prompt.match(/in (\w+)/);
        if (langMatch) {
          lastTargetLanguage = langMatch[1];
        }
        
        return JSON.stringify([
          {
            topic: `${lastTargetLanguage}-specific taboo`,
            context: `Sensitive in ${lastTargetLanguage} culture`,
            position: { start: 0, end: 10 }
          }
        ]);
      }
      
      if (prompt.includes('culturally sensitive topic')) {
        return JSON.stringify({
          reason: `Sensitive in ${lastTargetLanguage} culture`,
          severity: 'MEDIUM',
          alternatives: ['Alternative']
        });
      }
      
      if (prompt.includes('ambiguous cultural elements')) {
        return JSON.stringify([]);
      }
      
      return JSON.stringify({});
    });

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          originalText: fc.string({ minLength: 10, maxLength: 200 }),
          translatedText: fc.string({ minLength: 10, maxLength: 200 }),
          sourceLanguage: fc.constantFrom('en', 'es', 'fr'),
          targetLanguage: fc.constantFrom('en', 'es', 'fr', 'ha', 'yo', 'ig'),
        }).filter(req => req.sourceLanguage !== req.targetLanguage),
        async (request) => {
          try {
            const result = await culturalAnalysisService.analyze(
              request.originalText,
              request.translatedText,
              request.sourceLanguage,
              request.targetLanguage
            );
            
            // Verify taboo detection was called with target language
            const tabooStep = result.reasoningSteps.find(
              step => step.action === 'DETECT_TABOO'
            );
            expect(tabooStep).toBeDefined();
            expect(tabooStep?.input.language).toBe(request.targetLanguage);
            
            // Verify the target language was used in detection
            expect(lastTargetLanguage).toBe(request.targetLanguage);
            
            return true;
          } catch (error) {
            console.error('Property 3c test failed:', error);
            return false;
          }
        }
      ),
      { numRuns: 10, verbose: true }
    );
  }, 30000);
});
