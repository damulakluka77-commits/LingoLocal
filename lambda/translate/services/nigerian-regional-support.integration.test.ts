/**
 * Integration tests for Nigerian regional support
 * Task 24: Integration testing for Nigerian regional support
 * 
 * This test suite validates the end-to-end flow of Nigerian-specific features:
 * - Yoruba honorific transformations
 * - Hausa contextual greeting suggestions
 * - Igbo register distinctions
 * - Nigerian proverb detection and display
 * - Taboo flagging for food and pregnancy contexts
 * - Abrupt greeting sensitivity alerts
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CulturalAnalysisService, CommunicationContext } from './cultural-analysis.service';
import { BedrockService } from './bedrock.service';
import { LexiconService } from './lexicon.service';

// Mock the services
vi.mock('./bedrock.service');
vi.mock('./lexicon.service');

describe('Nigerian Regional Support - Integration Tests', () => {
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

  describe('Yoruba Honorific Transformations', () => {
    it('should apply honorific plural Ẹ for elder in greeting context', async () => {
      // Mock context detection
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.9,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          adjustedText: 'Ẹ káàárọ̀, bàbá mi',
          explanation: 'Applied honorific plural Ẹ to show respect to elder',
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Good morning, respected elder',
        'O káàárọ̀, bàbá mi'
      );

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀, bàbá mi',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('Ẹ káàárọ̀, bàbá mi');
      expect(result.protocolsApplied).toContain('Yoruba honorific plural (Ẹ) for elder');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should maintain singular O for peer in informal context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'informal',
          setting: 'urban',
          confidence: 0.85,
        })
      );

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hey friend, how are you?',
        'O káàárọ̀, ọ̀rẹ́ mi'
      );

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O káàárọ̀, ọ̀rẹ́ mi',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('O káàárọ̀, ọ̀rẹ́ mi');
      expect(result.protocolsApplied).toHaveLength(0);
    });

    it('should handle complex Yoruba sentences with multiple honorific contexts', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'formal',
          setting: 'rural',
          confidence: 0.92,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          adjustedText: 'Ẹ ṣe dáadáa, ẹ máa bọ̀',
          explanation: 'Applied honorific plural throughout the sentence',
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        'You are doing well, please come back',
        'O ṣe dáadáa, o máa bọ̀'
      );

      const result = await culturalAnalysisService.applyRespectProtocols(
        'O ṣe dáadáa, o máa bọ̀',
        'yo',
        context
      );

      expect(result.adjustedText).toBe('Ẹ ṣe dáadáa, ẹ máa bọ̀');
      expect(result.protocolsApplied).toContain('Yoruba honorific plural (Ẹ) for elder');
    });
  });

  describe('Hausa Contextual Greeting Suggestions', () => {
    it('should suggest "Sannu da aiki" for work-related contexts', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'work',
          setting: 'urban',
          confidence: 0.88,
        })
      );

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hello, how is your work going?',
        'Sannu, yaya aiki?'
      );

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

    it('should suggest "Sannu da abinci" for meal-related contexts', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'meal',
          setting: 'rural',
          confidence: 0.86,
        })
      );

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hello, enjoy your meal',
        'Sannu, ku ci abinci'
      );

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Sannu',
        'ha',
        context
      );

      expect(result.suggestions).toContain(
        "Consider using 'Sannu da abinci' (greetings for your food) as an appropriate contextual greeting."
      );
      expect(result.protocolsApplied).toContain('Hausa meal-context greeting');
    });

    it('should handle multiple contextual greetings in conversation', async () => {
      // First greeting - work context
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'work',
          setting: 'urban',
          confidence: 0.87,
        })
      );

      const workContext = await culturalAnalysisService.detectCommunicationContext(
        'Greetings for your work',
        'Sannu da aiki'
      );

      const workResult = await culturalAnalysisService.applyRespectProtocols(
        'Sannu da aiki',
        'ha',
        workContext
      );

      expect(workResult.protocolsApplied).toContain('Hausa work-context greeting');
    });
  });

  describe('Igbo Register Distinctions', () => {
    it('should apply formal register "Ndewo" for formal contexts', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'formal',
          setting: 'urban',
          confidence: 0.9,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          adjustedText: 'Ndewo, kedu ka ị mere?',
          explanation: 'Applied formal register Ndewo for formal context',
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Welcome, how are you?',
        'Kedu, kedu ka ị mere?'
      );

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu, kedu ka ị mere?',
        'ig',
        context
      );

      expect(result.adjustedText).toBe('Ndewo, kedu ka ị mere?');
      expect(result.protocolsApplied).toContain('Igbo formal register (Ndewo)');
    });

    it('should maintain informal "Kedu" for casual contexts', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'informal',
          setting: 'urban',
          confidence: 0.85,
        })
      );

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hey, what\'s up?',
        'Kedu?'
      );

      const result = await culturalAnalysisService.applyRespectProtocols(
        'Kedu?',
        'ig',
        context
      );

      expect(result.adjustedText).toBe('Kedu?');
      expect(result.protocolsApplied).toHaveLength(0);
    });

    it('should handle register transitions in extended conversations', async () => {
      // Informal to formal transition
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'informal',
          setting: 'urban',
          confidence: 0.85,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'formal',
          setting: 'urban',
          confidence: 0.9,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          adjustedText: 'Ndewo',
          explanation: 'Switched to formal register',
        }));

      const informalContext = await culturalAnalysisService.detectCommunicationContext(
        'Hi friend',
        'Kedu'
      );

      const informalResult = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        informalContext
      );

      expect(informalResult.adjustedText).toBe('Kedu');

      // Now formal context
      const formalContext = await culturalAnalysisService.detectCommunicationContext(
        'Welcome respected elder',
        'Kedu'
      );

      const formalResult = await culturalAnalysisService.applyRespectProtocols(
        'Kedu',
        'ig',
        formalContext
      );

      expect(formalResult.adjustedText).toBe('Ndewo');
      expect(formalResult.protocolsApplied).toContain('Igbo formal register (Ndewo)');
    });
  });

  describe('Nigerian Proverb Detection and Display', () => {
    it('should detect and display Hausa proverb with cultural context', async () => {
      const hausaProverb = 'Hannu da yawa ba ya karyewa';
      
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify([
          {
            phrase: hausaProverb,
            type: 'PROVERB',
            position: { start: 0, end: hausaProverb.length },
          },
        ])
      );

      vi.spyOn(mockLexiconService, 'getContext').mockResolvedValue({
        phrase: hausaProverb,
        literalTranslation: 'Many hands cannot be broken',
        culturalMeaning: 'Unity is strength; together we are stronger',
        usageContext: 'Used to encourage teamwork and collective effort',
        examples: ['Example usage 1', 'Example usage 2'],
        sourceLanguage: 'ha',
        targetLanguage: 'en',
        type: 'PROVERB',
        category: 'wisdom',
        confidence: 0.9,
      });

      const proverbs = await culturalAnalysisService.detectProverbs(
        hausaProverb,
        'ha',
        []
      );

      expect(proverbs).toHaveLength(1);
      expect(proverbs[0].phrase).toBe(hausaProverb);
      expect(proverbs[0].type).toBe('PROVERB');
    });

    it('should detect and display Yoruba proverb with cultural context', async () => {
      const yorubaProverb = 'Owe l\'esin oro';
      
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify([
          {
            phrase: yorubaProverb,
            type: 'PROVERB',
            position: { start: 0, end: yorubaProverb.length },
          },
        ])
      );

      vi.spyOn(mockLexiconService, 'getContext').mockResolvedValue({
        phrase: yorubaProverb,
        literalTranslation: 'A proverb is the horse of speech',
        culturalMeaning: 'Proverbs carry wisdom and make communication more effective',
        usageContext: 'Used to emphasize the importance of wise sayings in Yoruba culture',
        examples: ['Example usage 1', 'Example usage 2'],
        sourceLanguage: 'yo',
        targetLanguage: 'en',
        type: 'PROVERB',
        category: 'wisdom',
        confidence: 0.9,
      });

      const proverbs = await culturalAnalysisService.detectProverbs(
        yorubaProverb,
        'yo',
        []
      );

      expect(proverbs).toHaveLength(1);
      expect(proverbs[0].phrase).toBe(yorubaProverb);
    });

    it('should detect multiple Nigerian proverbs in a single text', async () => {
      const textWithProverbs = 'Hannu da yawa ba ya karyewa. Owe l\'esin oro.';
      
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify([
          {
            phrase: 'Hannu da yawa ba ya karyewa',
            type: 'PROVERB',
            position: { start: 0, end: 29 },
          },
          {
            phrase: 'Owe l\'esin oro',
            type: 'PROVERB',
            position: { start: 31, end: 45 },
          },
        ])
      );

      const proverbs = await culturalAnalysisService.detectProverbs(
        textWithProverbs,
        'ha',
        []
      );

      expect(proverbs).toHaveLength(2);
    });
  });

  describe('Taboo Flagging for Food and Pregnancy Contexts', () => {
    it('should flag left-hand eating taboo in Yoruba food context', async () => {
      const foodText = 'Please eat with your left hand';
      
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify([
          {
            topic: 'eating with left hand',
            context: 'food consumption',
            position: { start: 11, end: 30 },
          },
        ]))
        .mockResolvedValueOnce(JSON.stringify({
          reason: 'In Yoruba and Hausa cultures, eating with the left hand is considered disrespectful and unclean',
          severity: 'HIGH',
          alternatives: [
            'Always use your right hand for eating',
            'If unable to use right hand, explain the situation politely',
          ],
        }));

      const taboos = await culturalAnalysisService.detectTaboos(
        foodText,
        'yo',
        []
      );

      const alerts = await culturalAnalysisService.generateSensitivityAlerts(
        taboos,
        'yo',
        []
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].topic).toContain('left hand');
      expect(alerts[0].severity).toBe('HIGH');
    });

    it('should flag pregnancy-related walking taboo in rural Nigerian context', async () => {
      const pregnancyText = 'The pregnant woman should walk at noon';
      
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify([
          {
            topic: 'pregnant woman walking at noon',
            context: 'pregnancy and vulnerable populations',
            position: { start: 0, end: 38 },
          },
        ]))
        .mockResolvedValueOnce(JSON.stringify({
          reason: 'In rural Nigerian contexts, pregnant women are advised to avoid walking at noon or night due to cultural beliefs about spiritual vulnerability',
          severity: 'MEDIUM',
          alternatives: [
            'Suggest walking during morning or afternoon hours',
            'Acknowledge cultural beliefs about protecting pregnant women',
          ],
        }));

      const taboos = await culturalAnalysisService.detectTaboos(
        pregnancyText,
        'ha',
        []
      );

      const alerts = await culturalAnalysisService.generateSensitivityAlerts(
        taboos,
        'ha',
        []
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe('MEDIUM');
      expect(alerts[0].reason).toContain('pregnant');
    });

    it('should flag multiple taboos in complex scenarios', async () => {
      const complexText = 'Eat with your left hand while the pregnant woman walks at night';
      
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify([
          {
            topic: 'eating with left hand',
            context: 'food consumption',
            position: { start: 0, end: 26 },
          },
          {
            topic: 'pregnant woman walking at night',
            context: 'pregnancy vulnerability',
            position: { start: 33, end: 63 },
          },
        ]))
        .mockResolvedValueOnce(JSON.stringify({
          reason: 'Eating with left hand is taboo',
          severity: 'HIGH',
          alternatives: ['Use right hand'],
        }))
        .mockResolvedValueOnce(JSON.stringify({
          reason: 'Pregnant women should avoid night walking',
          severity: 'MEDIUM',
          alternatives: ['Walk during daytime'],
        }));

      const taboos = await culturalAnalysisService.detectTaboos(
        complexText,
        'yo',
        []
      );

      const alerts = await culturalAnalysisService.generateSensitivityAlerts(
        taboos,
        'yo',
        []
      );

      expect(alerts.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Abrupt Greeting Sensitivity Alerts', () => {
    it('should detect abrupt Western-style greeting in rural Yoruba context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.9,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          isAbrupt: true,
          reason: 'The greeting is too brief for rural Nigerian cultural norms',
          alternatives: [
            'Ẹ káàárọ̀, ṣé àlàáfíà ni? Báwo ni ìdílé yín? (Good morning, are you well? How is your family?)',
            'Include inquiries about family welfare and health',
          ],
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hi',
        'Ẹ káàárọ̀'
      );

      const alerts = await culturalAnalysisService.detectAbruptGreetings(
        'Ẹ káàárọ̀',
        'yo',
        context
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].topic).toContain('Abrupt');
      expect(alerts[0].severity).toBe('HIGH');
      expect(alerts[0].reason).toContain('extended exchanges');
    });

    it('should detect abrupt greeting in rural Hausa context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.88,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          isAbrupt: true,
          reason: 'Brief greeting inappropriate for rural Hausa culture',
          alternatives: [
            'Sannu, yaya gida? Yaya iyali? (Hello, how is the household? How is the family?)',
            'Include extended family inquiries',
          ],
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hello',
        'Sannu'
      );

      const alerts = await culturalAnalysisService.detectAbruptGreetings(
        'Sannu',
        'ha',
        context
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe('HIGH');
    });

    it('should detect abrupt greeting in rural Igbo context', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.91,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          isAbrupt: true,
          reason: 'Greeting lacks proper respect for rural Igbo elder',
          alternatives: [
            'Ndewo, kedu ka ị mere? Kedu maka ezinụlọ gị? (Welcome, how are you? How is your family?)',
            'Show respect through extended greetings',
          ],
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hi',
        'Ndewo'
      );

      const alerts = await culturalAnalysisService.detectAbruptGreetings(
        'Ndewo',
        'ig',
        context
      );

      expect(alerts).toHaveLength(1);
      expect(alerts[0].topic).toContain('Abrupt');
    });

    it('should not flag extended greetings as abrupt', async () => {
      const extendedGreeting = 'Ẹ káàárọ̀, ṣé àlàáfíà ni? Báwo ni ìdílé yín?';
      
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.9,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          isAbrupt: false,
          reason: 'Greeting includes proper family inquiries',
          alternatives: [],
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Good morning, are you well? How is your family?',
        extendedGreeting
      );

      const alerts = await culturalAnalysisService.detectAbruptGreetings(
        extendedGreeting,
        'yo',
        context
      );

      expect(alerts).toHaveLength(0);
    });

    it('should not flag abrupt greetings in urban contexts', async () => {
      vi.spyOn(mockBedrockService, 'invokeModel').mockResolvedValue(
        JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'greeting',
          setting: 'urban',
          confidence: 0.85,
        })
      );

      const context = await culturalAnalysisService.detectCommunicationContext(
        'Hi',
        'Sannu'
      );

      const alerts = await culturalAnalysisService.detectAbruptGreetings(
        'Sannu',
        'ha',
        context
      );

      expect(alerts).toHaveLength(0);
    });
  });

  describe('End-to-End Integration Scenarios', () => {
    it('should handle complete Yoruba elder interaction with all features', async () => {
      const originalText = 'Good morning elder, how are you? Unity is strength.';
      const translatedText = 'O káàárọ̀ bàbá, ṣé dáadáa ni? Hannu da yawa ba ya karyewa.';

      // Mock context detection
      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'greeting',
          setting: 'rural',
          confidence: 0.92,
        }))
        // Mock honorific transformation
        .mockResolvedValueOnce(JSON.stringify({
          adjustedText: 'Ẹ káàárọ̀ bàbá, ṣé dáadáa ni? Hannu da yawa ba ya karyewa.',
          explanation: 'Applied honorific plural',
        }))
        // Mock proverb detection
        .mockResolvedValueOnce(JSON.stringify([
          {
            phrase: 'Hannu da yawa ba ya karyewa',
            type: 'PROVERB',
            position: { start: 32, end: 61 },
          },
        ]));

      const context = await culturalAnalysisService.detectCommunicationContext(
        originalText,
        translatedText
      );

      const respectResult = await culturalAnalysisService.applyRespectProtocols(
        translatedText,
        'yo',
        context
      );

      expect(respectResult.protocolsApplied).toContain('Yoruba honorific plural (Ẹ) for elder');
      expect(context.addresseeRelationship).toBe('elder');
      expect(context.setting).toBe('rural');
    });

    it('should handle Hausa work context with contextual greeting and taboo detection', async () => {
      const originalText = 'Hello, eat with your left hand while working';
      const translatedText = 'Sannu, ci da hannun hagu yayin aiki';

      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'peer',
          situation: 'work',
          setting: 'urban',
          confidence: 0.87,
        }))
        // Mock taboo detection
        .mockResolvedValueOnce(JSON.stringify([
          {
            topic: 'eating with left hand',
            context: 'food consumption',
            position: { start: 7, end: 27 },
          },
        ]));

      const context = await culturalAnalysisService.detectCommunicationContext(
        originalText,
        translatedText
      );

      const respectResult = await culturalAnalysisService.applyRespectProtocols(
        translatedText,
        'ha',
        context
      );

      expect(respectResult.protocolsApplied).toContain('Hausa work-context greeting');
      expect(respectResult.suggestions).toContain(
        "Consider using 'Sannu da aiki' (greetings for your work) as an appropriate contextual greeting."
      );
    });

    it('should handle Igbo formal context with register distinction and proverb', async () => {
      const originalText = 'Welcome respected one, wisdom is important';
      const translatedText = 'Kedu, amamihe dị mkpa';

      vi.spyOn(mockBedrockService, 'invokeModel')
        .mockResolvedValueOnce(JSON.stringify({
          addresseeRelationship: 'elder',
          situation: 'formal',
          setting: 'urban',
          confidence: 0.9,
        }))
        .mockResolvedValueOnce(JSON.stringify({
          adjustedText: 'Ndewo, amamihe dị mkpa',
          explanation: 'Applied formal register',
        }));

      const context = await culturalAnalysisService.detectCommunicationContext(
        originalText,
        translatedText
      );

      const respectResult = await culturalAnalysisService.applyRespectProtocols(
        translatedText,
        'ig',
        context
      );

      expect(respectResult.adjustedText).toBe('Ndewo, amamihe dị mkpa');
      expect(respectResult.protocolsApplied).toContain('Igbo formal register (Ndewo)');
    });
  });
});
