/**
 * Unit tests for CulturalAnalysisService - detectCommunicationContext method
 * Task 21.1: Create respect protocol detection logic
 * Requirements: 14.8, 14.9
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CulturalAnalysisService, CommunicationContext } from './cultural-analysis.service';
import { BedrockService } from './bedrock.service';
import { LexiconService } from './lexicon.service';

// Mock the services
vi.mock('./bedrock.service');
vi.mock('./lexicon.service');

describe('CulturalAnalysisService - detectCommunicationContext', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  // Mock DynamoDBService for LexiconService constructor
  const mockDynamoDBService = {
    getItem: vi.fn(),
    putItem: vi.fn(),
    query: vi.fn(),
    scan: vi.fn()
  } as any;

  beforeEach(() => {
    // Create mock instances
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService(mockDynamoDBService);
    
    // Initialize service with mocks
    culturalAnalysisService = new CulturalAnalysisService(
      mockBedrockService,
      mockLexiconService
    );
  });

  describe('Addressee Relationship Detection', () => {
    it('should detect elder relationship', async () => {
      // Mock Bedrock response for elder detection
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.9,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Good morning, sir. How are you today?',
        'Buenos días, señor. ¿Cómo está usted hoy?'
      );

      expect(result.addresseeRelationship).toBe('elder');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should detect peer relationship', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'informal',
          setting: 'urban',
          confidence: 0.85,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Hey, what are you up to?',
        'Oye, ¿qué haces?'
      );

      expect(result.addresseeRelationship).toBe('peer');
    });

    it('should detect younger relationship', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'younger',
          situation: 'informal',
          setting: 'urban',
          confidence: 0.8,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Come here, child',
        'Ven aquí, niño'
      );

      expect(result.addresseeRelationship).toBe('younger');
    });

    it('should return unknown when relationship cannot be determined', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'unknown',
          situation: 'greeting',
          setting: 'unknown',
          confidence: 0.4,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Hello',
        'Hola'
      );

      expect(result.addresseeRelationship).toBe('unknown');
      expect(result.confidence).toBeLessThan(0.5);
    });
  });

  describe('Situation Detection', () => {
    it('should detect work situation', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'work',
          setting: 'urban',
          confidence: 0.9,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Can you send me the report?',
        '¿Puedes enviarme el informe?'
      );

      expect(result.situation).toBe('work');
    });

    it('should detect meal situation', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'meal',
          setting: 'rural',
          confidence: 0.85,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Would you like some food?',
        '¿Te gustaría algo de comida?'
      );

      expect(result.situation).toBe('meal');
    });

    it('should detect greeting situation', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.9,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Good morning, how is your family?',
        'Buenos días, ¿cómo está su familia?'
      );

      expect(result.situation).toBe('greeting');
    });

    it('should detect formal situation', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'formal',
          setting: 'urban',
          confidence: 0.88,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'It is an honor to meet you',
        'Es un honor conocerle'
      );

      expect(result.situation).toBe('formal');
    });

    it('should detect informal situation', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'informal',
          setting: 'urban',
          confidence: 0.85,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'What\'s up?',
        '¿Qué tal?'
      );

      expect(result.situation).toBe('informal');
    });
  });

  describe('Setting Detection', () => {
    it('should detect urban setting', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'work',
          setting: 'urban',
          confidence: 0.85,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Let\'s meet at the office',
        'Nos vemos en la oficina'
      );

      expect(result.setting).toBe('urban');
    });

    it('should detect rural setting', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.9,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'How is the harvest?',
        '¿Cómo está la cosecha?'
      );

      expect(result.setting).toBe('rural');
    });

    it('should return unknown setting when cannot be determined', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'informal',
          setting: 'unknown',
          confidence: 0.6,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Hello',
        'Hola'
      );

      expect(result.setting).toBe('unknown');
    });
  });

  describe('Confidence Scores (Requirement 14.8)', () => {
    it('should provide confidence scores for context detection', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.92,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Good morning, respected elder',
        'Buenos días, respetado anciano'
      );

      expect(result.confidence).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should clamp confidence scores to valid range', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 1.5, // Invalid - should be clamped to 1.0
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Test text',
        'Texto de prueba'
      );

      expect(result.confidence).toBeLessThanOrEqual(1.0);
    });

    it('should provide low confidence for ambiguous context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'unknown',
          situation: undefined,
          setting: 'unknown',
          confidence: 0.3,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Hi',
        'Hola'
      );

      expect(result.confidence).toBeLessThan(0.5);
    });
  });

  describe('Error Handling (Requirement 14.9)', () => {
    it('should handle Bedrock service errors gracefully', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockRejectedValue(
        new Error('Bedrock service unavailable')
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Test text',
        'Texto de prueba'
      );

      // Should return unknown context with zero confidence on error
      expect(result.addresseeRelationship).toBe('unknown');
      expect(result.setting).toBe('unknown');
      expect(result.confidence).toBe(0.0);
    });

    it('should handle invalid JSON responses', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        'Invalid JSON response'
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Test text',
        'Texto de prueba'
      );

      // Should return unknown context with low confidence
      expect(result.addresseeRelationship).toBe('unknown');
      expect(result.confidence).toBeLessThanOrEqual(0.5);
    });

    it('should validate and normalize invalid addressee relationship values', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'invalid_value',
          situation: 'greeting',
          setting: 'urban',
          confidence: 0.8,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Test text',
        'Texto de prueba'
      );

      expect(result.addresseeRelationship).toBe('unknown');
    });

    it('should validate and normalize invalid situation values', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'invalid_situation',
          setting: 'urban',
          confidence: 0.8,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Test text',
        'Texto de prueba'
      );

      expect(result.situation).toBeUndefined();
    });

    it('should validate and normalize invalid setting values', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'greeting',
          setting: 'invalid_setting',
          confidence: 0.8,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Test text',
        'Texto de prueba'
      );

      expect(result.setting).toBe('unknown');
    });
  });

  describe('Integration with Nigerian Languages', () => {
    it('should detect context for Yoruba elder greeting', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.95,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Good morning, respected elder',
        'Ẹ káàárọ̀, bàbá mi' // Yoruba with honorific
      );

      expect(result.addresseeRelationship).toBe('elder');
      expect(result.situation).toBe('greeting');
      expect(result.setting).toBe('rural');
    });

    it('should detect context for Hausa work greeting', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'work',
          setting: 'urban',
          confidence: 0.88,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Greetings for your work',
        'Sannu da aiki' // Hausa work greeting
      );

      expect(result.situation).toBe('work');
    });

    it('should detect context for Igbo formal greeting', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'formal',
          setting: 'urban',
          confidence: 0.9,
        })
      );

      const result = await culturalAnalysisService.detectCommunicationContext(
        'Welcome',
        'Ndewo' // Igbo formal greeting
      );

      expect(result.situation).toBe('formal');
    });
  });
});

describe('CulturalAnalysisService - applyRespectProtocols (Yoruba Honorific)', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  // Mock DynamoDBService for LexiconService constructor
  const mockDynamoDBService = {
    getItem: vi.fn(),
    putItem: vi.fn(),
    query: vi.fn(),
    scan: vi.fn()
  } as any;

  beforeEach(() => {
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService(mockDynamoDBService);
    culturalAnalysisService = new CulturalAnalysisService(
      mockBedrockService,
      mockLexiconService
    );
  });

  describe('Yoruba Honorific Protocol (Requirements 14.1, 14.2)', () => {
    it('should apply honorific plural Ẹ for elder addressee', async () => {
      // Mock Bedrock response for honorific transformation
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ẹ káàárọ̀',
          changes: ["Changed 'O' to 'Ẹ' for elder respect"],
          explanation: 'Applied honorific plural form to show respect to an elder',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('Ẹ káàárọ̀');
      expect(result.protocolsApplied).toContain('Yoruba honorific plural (Ẹ) for elder');
      expect(result.originalText).toBe('O káàárọ̀');
    });

    it('should not transform text for peer addressee', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'informal',
        setting: 'urban',
        confidence: 0.85,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('O káàárọ̀');
      expect(result.protocolsApplied).toHaveLength(0);
      expect(result.suggestions).toContain(
        "The singular form 'O' is appropriate when addressing peers or younger individuals in Yoruba."
      );
    });

    it('should not transform text for younger addressee', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'younger',
        situation: 'informal',
        setting: 'urban',
        confidence: 0.85,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('O káàárọ̀');
      expect(result.protocolsApplied).toHaveLength(0);
    });

    it('should provide guidance for unknown addressee relationship', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'unknown',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.5,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.suggestions.some(s => s.includes('Ẹ') && s.includes('O'))).toBe(true);
    });
  });

  describe('Confidence Scores (Requirement 14.8)', () => {
    it('should provide confidence scores for protocol application', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ẹ káàárọ̀',
          changes: ["Changed 'O' to 'Ẹ'"],
          explanation: 'Applied honorific',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.confidence).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should have high confidence when protocols are successfully applied', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ẹ káàárọ̀',
          changes: ["Changed 'O' to 'Ẹ'"],
          explanation: 'Applied honorific',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.confidence).toBeGreaterThan(0.8);
    });
  });

  describe('Clarification Prompts (Requirement 14.9)', () => {
    it('should prompt for clarification when context confidence is low', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'unknown',
        situation: undefined,
        setting: 'unknown',
        confidence: 0.5, // Below threshold of 0.7
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.clarificationNeeded).toBe(true);
      expect(result.clarificationPrompt).toBeDefined();
      expect(result.clarificationPrompt).toContain('Yoruba');
    });

    it('should not prompt for clarification when context confidence is high', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ẹ káàárọ̀',
          changes: ["Changed 'O' to 'Ẹ'"],
          explanation: 'Applied honorific',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9, // Above threshold
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.clarificationNeeded).toBe(false);
    });

    it('should generate appropriate clarification prompt for missing addressee', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'unknown',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.6,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.clarificationPrompt).toContain('Who are you addressing');
    });

    it('should generate appropriate clarification prompt for missing situation', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: undefined,
        setting: 'rural',
        confidence: 0.6,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.clarificationPrompt).toContain('context of this communication');
    });

    it('should generate appropriate clarification prompt for missing setting', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'unknown',
        confidence: 0.6,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      expect(result.clarificationPrompt).toContain('setting');
    });
  });

  describe('Error Handling', () => {
    it('should handle Bedrock service errors gracefully', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockRejectedValue(
        new Error('Bedrock service unavailable')
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      // Should still return a result with guidance
      expect(result.originalText).toBe('O káàárọ̀');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should handle invalid JSON responses from Bedrock', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        'Invalid JSON response'
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀',
        'yo',
        context
      );

      // Should provide guidance even if transformation fails
      expect(result.suggestions.length).toBeGreaterThan(0);
    });
  });

  describe('Integration Scenarios', () => {
    it('should handle complex Yoruba sentence with elder addressee', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ẹ ṣe dáadáa, ẹ máa bọ̀',
          changes: [
            "Changed 'O ṣe' to 'Ẹ ṣe'",
            "Changed 'o máa' to 'ẹ máa'",
          ],
          explanation: 'Applied honorific plural throughout the sentence',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.95,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O ṣe dáadáa, o máa bọ̀',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('Ẹ ṣe dáadáa, ẹ máa bọ̀');
      expect(result.protocolsApplied).toContain('Yoruba honorific plural (Ẹ) for elder');
    });

    it('should preserve text when no transformation is needed', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'informal',
        setting: 'urban',
        confidence: 0.85,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Báwo ni?',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('Báwo ni?');
      expect(result.originalText).toBe('Báwo ni?');
    });
  });
});

describe('CulturalAnalysisService - applyRespectProtocols (Hausa Contextual Greetings)', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  // Mock DynamoDBService for LexiconService constructor
  const mockDynamoDBService = {
    getItem: vi.fn(),
    putItem: vi.fn(),
    query: vi.fn(),
    scan: vi.fn()
  } as any;

  beforeEach(() => {
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService(mockDynamoDBService);
    culturalAnalysisService = new CulturalAnalysisService(
      mockBedrockService,
      mockLexiconService
    );
  });

  describe('Hausa Contextual Greetings (Requirements 14.3, 14.4, 14.5)', () => {
    it('should suggest "Sannu da aiki" for work-related contexts', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'work',
        setting: 'urban',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu',
        'ha',
        context
      );

      expect(result.suggestions).toContain(
        "Consider using 'Sannu da aiki' (greetings for your work) as an appropriate contextual greeting."
      );
      expect(result.protocolsApplied).toContain('Hausa work-context greeting');
      expect(result.originalText).toBe('Sannu');
      expect(result.adjustedText).toBe('Sannu');
    });

    it('should suggest "Sannu da abinci" for meal-related contexts', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'meal',
        setting: 'rural',
        confidence: 0.85,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu',
        'ha',
        context
      );

      expect(result.suggestions).toContain(
        "Consider using 'Sannu da abinci' (greetings for your food) as an appropriate contextual greeting."
      );
      expect(result.protocolsApplied).toContain('Hausa meal-context greeting');
      expect(result.originalText).toBe('Sannu');
      expect(result.adjustedText).toBe('Sannu');
    });

    it('should not suggest contextual greetings for non-work/meal contexts', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'greeting',
        setting: 'urban',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu',
        'ha',
        context
      );

      expect(result.suggestions).not.toContain(
        "Consider using 'Sannu da aiki' (greetings for your work) as an appropriate contextual greeting."
      );
      expect(result.suggestions).not.toContain(
        "Consider using 'Sannu da abinci' (greetings for your food) as an appropriate contextual greeting."
      );
      expect(result.protocolsApplied).toHaveLength(0);
    });

    it('should handle work context with elder addressee', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'work',
        setting: 'rural',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu',
        'ha',
        context
      );

      expect(result.suggestions).toContain(
        "Consider using 'Sannu da aiki' (greetings for your work) as an appropriate contextual greeting."
      );
      expect(result.protocolsApplied).toContain('Hausa work-context greeting');
    });

    it('should handle meal context with formal situation', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'meal',
        setting: 'urban',
        confidence: 0.8,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu da yamma',
        'ha',
        context
      );

      expect(result.suggestions).toContain(
        "Consider using 'Sannu da abinci' (greetings for your food) as an appropriate contextual greeting."
      );
      expect(result.protocolsApplied).toContain('Hausa meal-context greeting');
    });

    it('should provide confidence score for Hausa greetings', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'work',
        setting: 'urban',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu',
        'ha',
        context
      );

      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should handle unknown situation without suggestions', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'informal',
        setting: 'urban',
        confidence: 0.5,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu',
        'ha',
        context
      );

      expect(result.protocolsApplied).toHaveLength(0);
      expect(result.suggestions).not.toContain(
        "Consider using 'Sannu da aiki' (greetings for your work) as an appropriate contextual greeting."
      );
      expect(result.suggestions).not.toContain(
        "Consider using 'Sannu da abinci' (greetings for your food) as an appropriate contextual greeting."
      );
    });
  });
});

describe('CulturalAnalysisService - applyRespectProtocols (Igbo Register Distinction)', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  // Mock DynamoDBService for LexiconService constructor
  const mockDynamoDBService = {
    getItem: vi.fn(),
    putItem: vi.fn(),
    query: vi.fn(),
    scan: vi.fn()
  } as any;

  beforeEach(() => {
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService(mockDynamoDBService);
    culturalAnalysisService = new CulturalAnalysisService(
      mockBedrockService,
      mockLexiconService
    );
  });

  describe('Igbo Register Distinction (Requirements 14.6, 14.7)', () => {
    it('should apply formal register "Ndewo" for formal contexts', async () => {
      // Mock Bedrock response for formal register transformation
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ndewo, kedu ka ị mere?',
          changes: ["Changed informal 'Kedu' to formal 'Ndewo'"],
          explanation: 'Applied formal register for professional/formal context',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'formal',
        setting: 'urban',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu, kedu ka ị mere?',
        'ig',
        context
      );

      expect(result.adjustedText).toBe('Ndewo, kedu ka ị mere?');
      expect(result.protocolsApplied).toContain('Igbo formal register (Ndewo)');
      expect(result.originalText).toBe('Kedu, kedu ka ị mere?');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should not transform text for informal contexts', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'informal',
        setting: 'urban',
        confidence: 0.85,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu, kedu ka ị mere?',
        'ig',
        context
      );

      expect(result.adjustedText).toBe('Kedu, kedu ka ị mere?');
      expect(result.protocolsApplied).toHaveLength(0);
      expect(result.suggestions).toContain(
        "The informal greeting 'Kedu' is appropriate for casual conversations in Igbo."
      );
    });

    it('should provide guidance for ambiguous contexts', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'unknown',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.5,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        context
      );

      expect(result.adjustedText).toBe('Kedu');
      expect(result.protocolsApplied).toHaveLength(0);
      expect(result.suggestions).toContain(
        "Igbo uses different registers based on formality. Use 'Ndewo' for formal contexts and 'Kedu' for informal conversations."
      );
    });

    it('should handle formal context with elder addressee', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ndewo',
          changes: ["Changed 'Kedu' to 'Ndewo'"],
          explanation: 'Applied formal register',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'formal',
        setting: 'rural',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        context
      );

      expect(result.adjustedText).toBe('Ndewo');
      expect(result.protocolsApplied).toContain('Igbo formal register (Ndewo)');
    });

    it('should provide confidence score for Igbo register application', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          adjustedText: 'Ndewo',
          changes: ["Changed 'Kedu' to 'Ndewo'"],
          explanation: 'Applied formal register',
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'formal',
        setting: 'urban',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        context
      );

      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should handle Bedrock error gracefully', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockRejectedValue(
        new Error('Bedrock service unavailable')
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'formal',
        setting: 'urban',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        context
      );

      // Should not throw error, but provide guidance
      expect(result.adjustedText).toBe('Kedu');
      expect(result.suggestions).toContain(
        "In formal Igbo contexts, use 'Ndewo' (formal greeting) instead of 'Kedu' (informal greeting) to show respect."
      );
    });

    it('should handle invalid Bedrock response gracefully', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        'Invalid JSON response'
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'formal',
        setting: 'urban',
        confidence: 0.9,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        context
      );

      // Should not throw error, but provide guidance
      expect(result.adjustedText).toBe('Kedu');
      expect(result.suggestions).toContain(
        "In formal Igbo contexts, use 'Ndewo' (formal greeting) instead of 'Kedu' (informal greeting) to show respect."
      );
    });

    it('should not suggest register change for unknown situation', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'unknown',
        setting: 'urban',
        confidence: 0.5,
      };

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        context
      );

      expect(result.adjustedText).toBe('Kedu');
      expect(result.protocolsApplied).toHaveLength(0);
      expect(result.suggestions).toContain(
        "Igbo uses different registers based on formality. Use 'Ndewo' for formal contexts and 'Kedu' for informal conversations."
      );
    });
  });
});

describe('CulturalAnalysisService - detectAbruptGreetings (Requirements 16.1, 16.4)', () => {
  let culturalAnalysisService: CulturalAnalysisService;
  let mockBedrockService: BedrockService;
  let mockLexiconService: LexiconService;

  // Mock DynamoDBService for LexiconService constructor
  const mockDynamoDBService = {
    getItem: vi.fn(),
    putItem: vi.fn(),
    query: vi.fn(),
    scan: vi.fn()
  } as any;

  beforeEach(() => {
    mockBedrockService = new BedrockService();
    mockLexiconService = new LexiconService(mockDynamoDBService);
    culturalAnalysisService = new CulturalAnalysisService(
      mockBedrockService,
      mockLexiconService
    );
  });

  describe('Abrupt Greeting Detection in Rural Nigerian Contexts', () => {
    it('should detect abrupt greeting in rural Yoruba context', async () => {
      // Mock Bedrock response indicating abrupt greeting
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: true,
          reason: 'This greeting is too brief and lacks the traditional extended exchange',
          missingElements: ['family inquiries', 'extended exchange', 'honorifics'],
          alternatives: [
            'Ẹ káàárọ̀, ṣé àlàáfíà ni? Báwo ni ìdílé yín?',
            'Ẹ káàárọ̀ o, ṣé dáadáa ni? Kí ni ìròyìn ìdílé?',
          ],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      // Access private method through type assertion for testing
      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'yo', context);

      expect(alerts).toHaveLength(1);
      expect(alerts[0].topic).toBe('Abrupt Western-style greeting');
      expect(alerts[0].severity).toBe('HIGH');
      expect(alerts[0].reason).toContain('extended exchanges');
      expect(alerts[0].alternatives).toHaveLength(5);
    });

    it('should detect abrupt greeting in rural Hausa context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: true,
          reason: 'Brief greeting without family welfare inquiries',
          missingElements: ['family inquiries', 'extended exchange'],
          alternatives: [
            'Sannu, yaya gida? Yaya iyali?',
            'Sannu da zuwa, lafiya lau? Ina gida?',
          ],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.85,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hi', 'ha', context);

      expect(alerts).toHaveLength(1);
      expect(alerts[0].topic).toBe('Abrupt Western-style greeting');
      expect(alerts[0].severity).toBe('MEDIUM');
    });

    it('should detect abrupt greeting in rural Igbo context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: true,
          reason: 'Greeting lacks traditional extended exchange pattern',
          missingElements: ['family inquiries', 'extended exchange'],
          alternatives: [
            'Ndewo, kedu ka ị mere? Kedu maka ezinụlọ gị?',
            'Ndewo, ọ dị mma? Kedu ka ndị ụlọ gị mere?',
          ],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'ig', context);

      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe('HIGH');
    });

    it('should generate HIGH severity alert when addressing elder with missing honorifics', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: true,
          reason: 'Missing honorifics when addressing elder',
          missingElements: ['honorifics', 'family inquiries', 'extended exchange'],
          alternatives: [
            'Ẹ káàárọ̀, bàbá mi. Ṣé àlàáfíà ni?',
            'Ẹ káàárọ̀ o, ṣé dáadáa ni ẹ?',
          ],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.95,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Good morning', 'yo', context);

      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe('HIGH');
      expect(alerts[0].reason).toContain('honorifics');
    });

    it('should not generate alerts for non-Nigerian languages', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'en', context);

      expect(alerts).toHaveLength(0);
    });

    it('should not generate alerts for urban contexts', async () => {
      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'urban',
        confidence: 0.9,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'yo', context);

      expect(alerts).toHaveLength(0);
    });

    it('should not generate alerts when greeting is not abrupt', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: false,
          reason: 'Greeting includes appropriate extended exchange',
          missingElements: [],
          alternatives: [],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings(
        'Ẹ káàárọ̀, ṣé àlàáfíà ni? Báwo ni ìdílé yín?',
        'yo',
        context
      );

      expect(alerts).toHaveLength(0);
    });

    it('should handle Bedrock service errors gracefully', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockRejectedValue(
        new Error('Bedrock service unavailable')
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'yo', context);

      // Should not throw error, should return empty array
      expect(alerts).toHaveLength(0);
    });

    it('should handle invalid JSON responses gracefully', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        'Invalid JSON response'
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'elder',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.9,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'yo', context);

      // Should not throw error, should return empty array
      expect(alerts).toHaveLength(0);
    });

    it('should include cultural explanation in alert reason', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: true,
          reason: 'Brief greeting without traditional elements',
          missingElements: ['family inquiries'],
          alternatives: ['Extended greeting example'],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.85,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hi', 'ha', context);

      expect(alerts[0].reason).toContain('traditional greetings');
      expect(alerts[0].reason).toContain('2-5 minutes');
      expect(alerts[0].reason).toContain('family');
    });

    it('should determine MEDIUM severity for peer in rural context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: true,
          reason: 'Brief greeting',
          missingElements: ['family inquiries'],
          alternatives: ['Extended greeting'],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'peer',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.85,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'yo', context);

      expect(alerts[0].severity).toBe('MEDIUM');
    });

    it('should determine HIGH severity for unknown relationship in rural context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          isAbrupt: true,
          reason: 'Brief greeting',
          missingElements: ['family inquiries'],
          alternatives: ['Extended greeting'],
        })
      );

      const context: CommunicationContext = {
        addresseeRelationship: 'unknown',
        situation: 'greeting',
        setting: 'rural',
        confidence: 0.5,
      };

      const detectAbruptGreetings = (culturalAnalysisService as any).detectAbruptGreetings.bind(
        culturalAnalysisService
      );
      const alerts = await detectAbruptGreetings('Hello', 'yo', context);

      expect(alerts[0].severity).toBe('HIGH');
    });
  });
});
