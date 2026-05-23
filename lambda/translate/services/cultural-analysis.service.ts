import { BedrockService } from './bedrock.service';
import { LexiconService, CulturalContext } from './lexicon.service';
import { randomUUID } from 'crypto';

export interface CulturalContextCard {
  id: string;
  phrase: string;
  literalTranslation: string;
  culturalMeaning: string;
  usageContext: string;
  type: 'PROVERB' | 'IDIOM' | 'CUSTOM';
  position: { start: number; end: number };
  taboos?: string[];
  regionalContext?: string;
  respectProtocol?: string;
}

export interface SensitivityAlert {
  id: string;
  topic: string;
  reason: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  alternatives: string[];
  position: { start: number; end: number };
}

export interface ClarifyingQuestion {
  id: string;
  question: string;
  context: string;
  options?: string[];
  relatedPhrase?: string;
}

export interface CommunicationContext {
  addresseeRelationship?: 'elder' | 'peer' | 'younger' | 'unknown';
  situation?: 'work' | 'meal' | 'greeting' | 'formal' | 'informal';
  setting?: 'urban' | 'rural' | 'unknown';
  confidence: number;
}

export interface RespectProtocolResult {
  originalText: string;
  adjustedText: string;
  protocolsApplied: string[];
  confidence: number;
  suggestions: string[];
  clarificationNeeded?: boolean;
  clarificationPrompt?: string;
}

export interface CulturalAnalysis {
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  confidence: number;
  reasoningSteps: ReasoningStep[];
  clarifyingQuestions?: ClarifyingQuestion[];
}

export interface ReasoningStep {
  step: string;
  action: 'DETECT_PROVERB' | 'DETECT_TABOO' | 'RETRIEVE_CONTEXT' | 'GENERATE_CONTEXT' | 'DETECT_AMBIGUITY' | 'GENERATE_CLARIFICATION';
  input: any;
  output: any;
  confidence: number;
}

interface DetectedProverb {
  phrase: string;
  type: 'PROVERB' | 'IDIOM' | 'CUSTOM';
  position: { start: number; end: number };
}

interface DetectedTaboo {
  topic: string;
  context: string;
  position: { start: number; end: number };
}

export class CulturalAnalysisService {
  private bedrockService: BedrockService;
  private lexiconService: LexiconService;

  constructor(bedrockService: BedrockService, lexiconService: LexiconService) {
    this.bedrockService = bedrockService;
    this.lexiconService = lexiconService;
  }

  /**
   * Analyze text for cultural elements using multi-step reasoning (Strands Agents logic)
   * OPTIMIZED: Parallel execution of independent Bedrock calls
   */
  async analyze(
    originalText: string,
    translatedText: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<CulturalAnalysis> {
    const reasoningSteps: ReasoningStep[] = [];

    // OPTIMIZATION: Run independent detection steps in parallel (Steps 1-2)
    const [proverbs, taboos] = await Promise.all([
      this.detectProverbs(originalText, sourceLanguage, reasoningSteps),
      this.detectTaboos(translatedText, targetLanguage, reasoningSteps),
    ]);

    // OPTIMIZATION: Run context generation and ambiguity detection in parallel (Steps 3-6)
    const [culturalCards, sensitivityAlerts, clarifyingQuestionsPromise] = await Promise.all([
      this.retrieveCulturalContext(proverbs, sourceLanguage, targetLanguage, reasoningSteps),
      this.generateSensitivityAlerts(taboos, targetLanguage, reasoningSteps),
      // Start ambiguity detection early (will need cultural cards later)
      this.detectAmbiguousCulturalElements(
        originalText,
        translatedText,
        [], // Pass empty array initially, we'll generate questions after
        sourceLanguage,
        targetLanguage,
        reasoningSteps
      ),
    ]);

    // Generate clarifying questions from ambiguous elements
    const ambiguousElements = await clarifyingQuestionsPromise;
    const clarifyingQuestions: ClarifyingQuestion[] = [];
    
    // OPTIMIZATION: Generate all clarifying questions in parallel
    if (ambiguousElements.length > 0) {
      const questionPromises = ambiguousElements.map(element =>
        this.generateClarifyingQuestions(element, sourceLanguage, targetLanguage, reasoningSteps)
      );
      const questionArrays = await Promise.all(questionPromises);
      questionArrays.forEach(questions => clarifyingQuestions.push(...questions));
    }

    // Step 5: Detect abrupt greetings in Nigerian languages (rural contexts)
    // Requirements 16.1, 16.4: Check for brief Western-style greetings
    if (['ha', 'yo', 'ig'].includes(targetLanguage)) {
      const context = await this.detectCommunicationContext(originalText, translatedText);
      const greetingAlerts = await this.detectAbruptGreetings(
        translatedText,
        targetLanguage,
        context
      );
      sensitivityAlerts.push(...greetingAlerts);
    }

    // Step 7: Calculate overall confidence score
    const confidence = this.calculateConfidence(reasoningSteps);

    return {
      culturalCards,
      sensitivityAlerts,
      confidence,
      reasoningSteps,
      clarifyingQuestions,
    };
  }

  /**
   * Detect proverbs and idioms in text using Bedrock
   */
  async detectProverbs(
    text: string,
    language: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<DetectedProverb[]> {
    const prompt = `Analyze the following text in ${language} and identify any proverbs, idioms, or culturally-specific phrases. 

Text: "${text}"

Return a JSON array of detected phrases with their positions in the text. Each entry should have:
- phrase: the exact phrase from the text
- type: either "PROVERB", "IDIOM", or "CUSTOM"
- position: object with start and end character indices

If no cultural phrases are found, return an empty array [].

Example format:
[
  {
    "phrase": "break a leg",
    "type": "IDIOM",
    "position": { "start": 0, "end": 11 }
  }
]

Return only valid JSON, no additional text.`;

    try {
      const response = await this.bedrockService.invokeModel(prompt);
      const detected = this.parseJSONResponse<DetectedProverb[]>(response, []);

      reasoningSteps.push({
        step: 'Detect Proverbs',
        action: 'DETECT_PROVERB',
        input: { text, language },
        output: detected,
        confidence: 0.85,
      });

      return detected;
    } catch (error) {
      reasoningSteps.push({
        step: 'Detect Proverbs',
        action: 'DETECT_PROVERB',
        input: { text, language },
        output: { error: error instanceof Error ? error.message : 'Unknown error' },
        confidence: 0,
      });
      return [];
    }
  }

  /**
   * Detect social taboos in translated text using Bedrock
   */
  async detectTaboos(
    text: string,
    language: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<DetectedTaboo[]> {
    const prompt = `Analyze the following translated text in ${language} and identify any culturally sensitive topics, taboos, or potentially offensive content. Consider religious, social, and political sensitivities.

Text: "${text}"

Return a JSON array of detected sensitive topics. Each entry should have:
- topic: brief description of the sensitive topic
- context: explanation of why it's sensitive
- position: object with start and end character indices of the relevant text portion

If no sensitive topics are found, return an empty array [].

Example format:
[
  {
    "topic": "Religious reference",
    "context": "Direct religious references may be sensitive in secular contexts",
    "position": { "start": 15, "end": 30 }
  }
]

Return only valid JSON, no additional text.`;

    try {
      const response = await this.bedrockService.invokeModel(prompt);
      const detected = this.parseJSONResponse<DetectedTaboo[]>(response, []);

      reasoningSteps.push({
        step: 'Detect Taboos',
        action: 'DETECT_TABOO',
        input: { text, language },
        output: detected,
        confidence: 0.80,
      });

      return detected;
    } catch (error) {
      reasoningSteps.push({
        step: 'Detect Taboos',
        action: 'DETECT_TABOO',
        input: { text, language },
        output: { error: error instanceof Error ? error.message : 'Unknown error' },
        confidence: 0,
      });
      return [];
    }
  }

  /**
   * Retrieve cultural context from lexicon or generate using Bedrock
   */
  async retrieveCulturalContext(
    proverbs: DetectedProverb[],
    sourceLanguage: string,
    targetLanguage: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<CulturalContextCard[]> {
    const cards: CulturalContextCard[] = [];

    for (const proverb of proverbs) {
      try {
        // Try to retrieve from lexicon first
        let context = await this.lexiconService.getContext(
          proverb.phrase,
          sourceLanguage,
          targetLanguage
        );

        if (context) {
          // Found in lexicon
          reasoningSteps.push({
            step: 'Retrieve Context',
            action: 'RETRIEVE_CONTEXT',
            input: proverb,
            output: context,
            confidence: 0.95,
          });
        } else {
          // Not found, generate using Bedrock
          context = await this.generateCulturalContext(proverb, sourceLanguage, targetLanguage);

          // Store in lexicon for future use
          await this.lexiconService.storeContext(context);

          reasoningSteps.push({
            step: 'Generate Context',
            action: 'GENERATE_CONTEXT',
            input: proverb,
            output: context,
            confidence: 0.75,
          });
        }

        // Create cultural context card
        cards.push({
          id: randomUUID(),
          phrase: proverb.phrase,
          literalTranslation: context.literalTranslation,
          culturalMeaning: context.culturalMeaning,
          usageContext: context.usageContext,
          type: proverb.type,
          position: proverb.position,
        });
      } catch (error) {
        // Continue with other proverbs - error already logged in reasoning steps
      }
    }

    return cards;
  }

  /**
   * Generate cultural context for a phrase using Bedrock
   */
  private async generateCulturalContext(
    proverb: DetectedProverb,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<CulturalContext> {
    const prompt = `Provide detailed cultural context for the following phrase:

Phrase: "${proverb.phrase}"
Source Language: ${sourceLanguage}
Target Language: ${targetLanguage}
Type: ${proverb.type}

Provide the following information in JSON format:
1. literalTranslation: word-for-word translation
2. culturalMeaning: the deeper cultural significance and meaning
3. usageContext: when and how this phrase is typically used
4. examples: array of 2-3 example sentences using this phrase
5. category: cultural category (e.g., "family", "business", "religion", "social")

Example format:
{
  "literalTranslation": "to break a leg",
  "culturalMeaning": "A theatrical idiom wishing someone good luck, originating from superstitions about directly wishing good luck",
  "usageContext": "Used before performances or important events to wish someone success",
  "examples": ["Break a leg at your audition!", "I know you'll do great - break a leg!"],
  "category": "entertainment"
}

Return only valid JSON, no additional text.`;

    try {
      const response = await this.bedrockService.invokeModel(prompt);
      const contextData = this.parseJSONResponse<any>(response, {});

      return {
        phrase: proverb.phrase,
        sourceLanguage,
        targetLanguage,
        literalTranslation: contextData.literalTranslation || '',
        culturalMeaning: contextData.culturalMeaning || '',
        usageContext: contextData.usageContext || '',
        examples: contextData.examples || [],
        type: proverb.type,
        category: contextData.category || 'general',
        confidence: 0.75,
      };
    } catch (error) {
      // Return minimal context on error
      return {
        phrase: proverb.phrase,
        sourceLanguage,
        targetLanguage,
        literalTranslation: proverb.phrase,
        culturalMeaning: 'Cultural context unavailable',
        usageContext: 'Context generation failed',
        examples: [],
        type: proverb.type,
        category: 'general',
        confidence: 0.3,
      };
    }
  }

  /**
   * Generate sensitivity alerts for detected taboos
   */
  async generateSensitivityAlerts(
    taboos: DetectedTaboo[],
    targetLanguage: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<SensitivityAlert[]> {
    const alerts: SensitivityAlert[] = [];

    for (const taboo of taboos) {
      try {
        const prompt = `For the following culturally sensitive topic in ${targetLanguage}, provide:

Topic: ${taboo.topic}
Context: ${taboo.context}

Return a JSON object with:
1. reason: detailed explanation of why this is culturally sensitive
2. severity: one of "LOW", "MEDIUM", or "HIGH"
3. alternatives: array of 2-3 alternative phrasings that are more culturally appropriate

Example format:
{
  "reason": "This phrase may be offensive because...",
  "severity": "MEDIUM",
  "alternatives": ["Consider saying...", "A better approach would be..."]
}

Return only valid JSON, no additional text.`;

        const response = await this.bedrockService.invokeModel(prompt);
        const alertData = this.parseJSONResponse<any>(response, {});

        alerts.push({
          id: randomUUID(),
          topic: taboo.topic,
          reason: alertData.reason || taboo.context,
          severity: this.validateSeverity(alertData.severity),
          alternatives: alertData.alternatives || [],
          position: taboo.position,
        });
      } catch (error) {
        // Create minimal alert on error
        alerts.push({
          id: randomUUID(),
          topic: taboo.topic,
          reason: taboo.context,
          severity: 'MEDIUM',
          alternatives: [],
          position: taboo.position,
        });
      }
    }

    return alerts;
  }

  /**
   * Calculate overall confidence score from reasoning steps
   */
  private calculateConfidence(steps: ReasoningStep[]): number {
    if (steps.length === 0) return 1.0;

    const sum = steps.reduce((acc, step) => acc + step.confidence, 0);
    return Math.round((sum / steps.length) * 100) / 100;
  }

  /**
   * Parse JSON response with fallback
   */
  private parseJSONResponse<T>(response: string, fallback: T): T {
    try {
      // Try to extract JSON from response (handle cases where model adds extra text)
      const jsonMatch = response.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(response);
    } catch (error) {
      return fallback;
    }
  }

  /**
   * Validate severity level
   */
  private validateSeverity(severity: string): 'LOW' | 'MEDIUM' | 'HIGH' {
    const normalized = severity?.toUpperCase();
    if (normalized === 'LOW' || normalized === 'MEDIUM' || normalized === 'HIGH') {
      return normalized as 'LOW' | 'MEDIUM' | 'HIGH';
    }
    return 'MEDIUM'; // Default to MEDIUM if invalid
  }

  /**
   * Detect ambiguous cultural elements and generate clarifying questions
   * Requirement 9.3: When the Cultural_Analyzer identifies ambiguous cultural elements,
   * THE System SHALL use Amazon Bedrock to generate clarifying questions
   */
  async detectAmbiguityAndGenerateQuestions(
    originalText: string,
    translatedText: string,
    culturalCards: CulturalContextCard[],
    sourceLanguage: string,
    targetLanguage: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<ClarifyingQuestion[]> {
    const clarifyingQuestions: ClarifyingQuestion[] = [];

    // First, detect ambiguous cultural elements
    const ambiguousElements = await this.detectAmbiguousCulturalElements(
      originalText,
      translatedText,
      culturalCards,
      sourceLanguage,
      targetLanguage,
      reasoningSteps
    );

    // For each ambiguous element, generate clarifying questions
    for (const element of ambiguousElements) {
      try {
        const questions = await this.generateClarifyingQuestions(
          element,
          sourceLanguage,
          targetLanguage,
          reasoningSteps
        );
        clarifyingQuestions.push(...questions);
      } catch (error) {
        // Continue with other elements - error already logged in reasoning steps
      }
    }

    return clarifyingQuestions;
  }

  /**
   * Detect ambiguous cultural elements that need clarification
   */
  private async detectAmbiguousCulturalElements(
    originalText: string,
    translatedText: string,
    culturalCards: CulturalContextCard[],
    sourceLanguage: string,
    targetLanguage: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<any[]> {
    const prompt = `Analyze the following text for ambiguous cultural elements that may have multiple interpretations or require additional context for accurate translation.

Original Text (${sourceLanguage}): "${originalText}"
Translated Text (${targetLanguage}): "${translatedText}"

Consider:
1. Words or phrases with multiple cultural meanings
2. Context-dependent expressions
3. Cultural references that may be unclear
4. Idioms that could be interpreted literally or figuratively
5. Terms that vary significantly across regions or social groups

Return a JSON array of ambiguous elements. Each entry should have:
- phrase: the ambiguous phrase from the original text
- reason: why this element is ambiguous
- possibleInterpretations: array of 2-3 possible cultural interpretations
- position: object with start and end character indices in the original text

If no ambiguous elements are found, return an empty array [].

Example format:
[
  {
    "phrase": "family dinner",
    "reason": "The concept and customs around family dinners vary significantly across cultures",
    "possibleInterpretations": [
      "Formal multi-course meal with extended family",
      "Casual meal with immediate family only",
      "Large gathering with community members"
    ],
    "position": { "start": 10, "end": 23 }
  }
]

Return only valid JSON, no additional text.`;

    try {
      const response = await this.bedrockService.invokeModel(prompt);
      const detected = this.parseJSONResponse<any[]>(response, []);

      reasoningSteps.push({
        step: 'Detect Ambiguous Cultural Elements',
        action: 'DETECT_AMBIGUITY',
        input: { originalText, translatedText, sourceLanguage, targetLanguage },
        output: detected,
        confidence: 0.75,
      });

      return detected;
    } catch (error) {
      reasoningSteps.push({
        step: 'Detect Ambiguous Cultural Elements',
        action: 'DETECT_AMBIGUITY',
        input: { originalText, translatedText, sourceLanguage, targetLanguage },
        output: { error: error instanceof Error ? error.message : 'Unknown error' },
        confidence: 0,
      });
      return [];
    }
  }

  /**
   * Generate clarifying questions for an ambiguous cultural element
   */
  private async generateClarifyingQuestions(
    ambiguousElement: any,
    sourceLanguage: string,
    targetLanguage: string,
    reasoningSteps: ReasoningStep[]
  ): Promise<ClarifyingQuestion[]> {
    const prompt = `Generate clarifying questions to help resolve the ambiguity in the following cultural element:

Phrase: "${ambiguousElement.phrase}"
Reason for Ambiguity: ${ambiguousElement.reason}
Possible Interpretations: ${ambiguousElement.possibleInterpretations.join(', ')}
Source Language: ${sourceLanguage}
Target Language: ${targetLanguage}

Generate 1-2 specific questions that would help clarify the intended meaning. For each question, provide:
- question: the clarifying question to ask the user
- context: brief explanation of why this clarification is needed
- options: array of 2-4 possible answer options (if applicable)

Return a JSON array of questions.

Example format:
[
  {
    "question": "Is this referring to a formal or casual family gathering?",
    "context": "The formality level affects the appropriate translation and cultural context",
    "options": ["Formal multi-course meal", "Casual everyday meal", "Special occasion gathering"]
  }
]

Return only valid JSON, no additional text.`;

    try {
      const response = await this.bedrockService.invokeModel(prompt);
      const questionsData = this.parseJSONResponse<any[]>(response, []);

      const questions: ClarifyingQuestion[] = questionsData.map((q) => ({
        id: randomUUID(),
        question: q.question || '',
        context: q.context || '',
        options: q.options || [],
        relatedPhrase: ambiguousElement.phrase,
      }));

      reasoningSteps.push({
        step: 'Generate Clarifying Questions',
        action: 'GENERATE_CLARIFICATION',
        input: ambiguousElement,
        output: questions,
        confidence: 0.80,
      });

      return questions;
    } catch (error) {
      reasoningSteps.push({
        step: 'Generate Clarifying Questions',
        action: 'GENERATE_CLARIFICATION',
        input: ambiguousElement,
        output: { error: error instanceof Error ? error.message : 'Unknown error' },
        confidence: 0,
      });
      return [];
    }
  }

  /**
   * Detect communication context for respect protocol application
   * Requirements 14.8, 14.9: Detect addressee relationship, situation, and setting
   * with confidence scores for context detection
   */
  async detectCommunicationContext(
    originalText: string,
    translatedText: string
  ): Promise<CommunicationContext> {
        const prompt = `Analyze the following text and determine the communication context for applying cultural respect protocols:

    Original: "${originalText}"
    Translated: "${translatedText}"

    Determine the following context elements:

    1. Addressee Relationship: Who is being addressed?
       - "elder": Addressing someone older or in a position of respect (parent, elder, authority figure)
       - "peer": Addressing someone of similar age or status
       - "younger": Addressing someone younger or in a subordinate position
       - "unknown": Cannot determine from the text

    2. Situation: What is the context of the communication?
       - "work": Work-related or professional context
       - "meal": Food or dining-related context
       - "greeting": Greeting or salutation context
       - "formal": Formal or ceremonial context
       - "informal": Casual or informal context

    3. Setting: What is the physical or social setting?
       - "urban": Urban or city setting
       - "rural": Rural or village setting
       - "unknown": Cannot determine from the text

    4. Confidence: How confident are you in this assessment? (0.0 to 1.0)

    Return a JSON object with these fields:

    {
      "addresseeRelationship": "elder" | "peer" | "younger" | "unknown",
      "situation": "work" | "meal" | "greeting" | "formal" | "informal",
      "setting": "urban" | "rural" | "unknown",
      "confidence": 0.85
    }

    Return only valid JSON, no additional text.`;

    try {
      const response = await this.bedrockService.invokeModel(prompt);
      const contextData = this.parseJSONResponse<any>(response, {});

      // Validate and normalize the response
      const context: CommunicationContext = {
        addresseeRelationship: this.validateAddresseeRelationship(contextData.addresseeRelationship),
        situation: this.validateSituation(contextData.situation),
        setting: this.validateSetting(contextData.setting),
        confidence: typeof contextData.confidence === 'number'
          ? Math.max(0, Math.min(1, contextData.confidence))
          : 0.5,
      };

      return context;
    } catch (error) {
      // Return unknown context with low confidence on error
      return {
        addresseeRelationship: 'unknown',
        situation: undefined,
        setting: 'unknown',
        confidence: 0.0,
      };
    }
  }

  /**
   * Validate addressee relationship value
   */
  private validateAddresseeRelationship(
    value: string | undefined
  ): 'elder' | 'peer' | 'younger' | 'unknown' {
    const normalized = value?.toLowerCase();
    if (normalized === 'elder' || normalized === 'peer' || normalized === 'younger') {
      return normalized as 'elder' | 'peer' | 'younger';
    }
    return 'unknown';
  }

  /**
   * Validate situation value
   */
  private validateSituation(
    value: string | undefined
  ): 'work' | 'meal' | 'greeting' | 'formal' | 'informal' | undefined {
    const normalized = value?.toLowerCase();
    if (
      normalized === 'work' ||
      normalized === 'meal' ||
      normalized === 'greeting' ||
      normalized === 'formal' ||
      normalized === 'informal'
    ) {
      return normalized as 'work' | 'meal' | 'greeting' | 'formal' | 'informal';
    }
    return undefined;
  }

  /**
   * Validate setting value
   */
  private validateSetting(value: string | undefined): 'urban' | 'rural' | 'unknown' {
    const normalized = value?.toLowerCase();
    if (normalized === 'urban' || normalized === 'rural') {
      return normalized as 'urban' | 'rural';
    }
    return 'unknown';
  }

  /**
   * Apply respect protocols for Nigerian languages (Yoruba, Hausa, Igbo)
   * Requirements 14.1, 14.2, 14.8, 14.9: Apply honorific transformations with confidence scores
   * and clarification prompts for ambiguous contexts
   */
  async applyRespectProtocols(
    text: string,
    language: 'ha' | 'yo' | 'ig',
    context: CommunicationContext
  ): Promise<RespectProtocolResult> {
    const protocolsApplied: string[] = [];
    let adjustedText = text;
    const suggestions: string[] = [];
    let clarificationNeeded = false;
    let clarificationPrompt: string | undefined;

    // Requirement 14.9: When respect protocol context is ambiguous, prompt for clarification
    const AMBIGUITY_THRESHOLD = 0.7;
    if (context.confidence < AMBIGUITY_THRESHOLD) {
      clarificationNeeded = true;
      clarificationPrompt = this.generateContextClarificationPrompt(language, context);
    }

    // Requirement 14.1, 14.2: Yoruba honorific protocol
    if (language === 'yo') {
      const yorubaResult = await this.applyYorubaHonorificProtocol(
        text,
        context,
        clarificationNeeded
      );
      adjustedText = yorubaResult.adjustedText;
      protocolsApplied.push(...yorubaResult.protocolsApplied);
      suggestions.push(...yorubaResult.suggestions);
    }

    // Requirement 14.3, 14.4, 14.5: Hausa contextual greetings
    if (language === 'ha') {
      // Detect work-related contexts for 'Sannu da aiki'
      if (context.situation === 'work') {
        suggestions.push("Consider using 'Sannu da aiki' (greetings for your work) as an appropriate contextual greeting.");
        protocolsApplied.push('Hausa work-context greeting');
      }
      // Detect meal-related contexts for 'Sannu da abinci'
      else if (context.situation === 'meal') {
        suggestions.push("Consider using 'Sannu da abinci' (greetings for your food) as an appropriate contextual greeting.");
        protocolsApplied.push('Hausa meal-context greeting');
      }
    }

    // Requirement 14.6, 14.7: Igbo register distinction
    if (language === 'ig') {
      const igboResult = await this.applyIgboRegisterProtocol(
        text,
        context,
        clarificationNeeded
      );
      adjustedText = igboResult.adjustedText;
      protocolsApplied.push(...igboResult.protocolsApplied);
      suggestions.push(...igboResult.suggestions);
    }

    // Calculate confidence score for the protocol application
    // Requirement 14.8: Provide confidence scores indicating certainty of context detection
    const protocolConfidence = this.calculateProtocolConfidence(context, protocolsApplied);

    return {
      originalText: text,
      adjustedText,
      protocolsApplied,
      confidence: protocolConfidence,
      suggestions,
      clarificationNeeded,
      clarificationPrompt,
    };
  }

  /**
   * Apply Yoruba honorific protocol: 'Ẹ' (honorific plural) for elders vs 'O' (singular) for peers
   * Requirements 14.1, 14.2: Distinguish between honorific plural 'Ẹ' for elders and singular 'O' for peers
   */
  private async applyYorubaHonorificProtocol(
    text: string,
    context: CommunicationContext,
    clarificationNeeded: boolean
  ): Promise<{
    adjustedText: string;
    protocolsApplied: string[];
    suggestions: string[];
  }> {
    const protocolsApplied: string[] = [];
    const suggestions: string[] = [];
    let adjustedText = text;

    // Only apply honorific transformation if addressing an elder
    if (context.addresseeRelationship === 'elder') {
      const prompt = `Transform the following Yoruba text to use the honorific plural 'Ẹ' instead of singular 'O' to show respect to an elder.

Text: "${text}"

Instructions:
1. Replace singular second-person pronouns 'O' with honorific plural 'Ẹ'
2. Adjust verb forms to match the honorific plural
3. Maintain the natural flow and meaning of the text
4. Preserve all other aspects of the text

Return a JSON object with:
- adjustedText: the transformed text with honorific forms
- changes: array of specific changes made (e.g., "Changed 'O ṣe' to 'Ẹ ṣe'")
- explanation: brief explanation of the honorific transformation

Example format:
{
  "adjustedText": "Ẹ kú àárọ̀",
  "changes": ["Changed 'O' to 'Ẹ' for elder respect"],
  "explanation": "Applied honorific plural form to show respect to an elder"
}

Return only valid JSON, no additional text.`;

      try {
        const response = await this.bedrockService.invokeModel(prompt);
        const result = this.parseJSONResponse<any>(response, {});

        if (result.adjustedText && result.adjustedText !== text) {
          adjustedText = result.adjustedText;
          protocolsApplied.push('Yoruba honorific plural (Ẹ) for elder');
          
          if (result.explanation) {
            suggestions.push(result.explanation);
          }
          
          if (result.changes && Array.isArray(result.changes)) {
            suggestions.push(...result.changes);
          }
        } else if (!result.adjustedText) {
          // Invalid or empty response - provide guidance without transformation
          suggestions.push(
            "When addressing an elder in Yoruba, use the honorific plural 'Ẹ' instead of singular 'O' to show respect."
          );
        }
      } catch (error) {
        // On error, provide guidance without transformation
        suggestions.push(
          "When addressing an elder in Yoruba, use the honorific plural 'Ẹ' instead of singular 'O' to show respect."
        );
      }
    } else if (context.addresseeRelationship === 'peer' || context.addresseeRelationship === 'younger') {
      // For peers and younger people, singular 'O' is appropriate
      suggestions.push(
        "The singular form 'O' is appropriate when addressing peers or younger individuals in Yoruba."
      );
    } else if (context.addresseeRelationship === 'unknown' || clarificationNeeded) {
      // Ambiguous context - provide guidance
      suggestions.push(
        "Yoruba uses different forms based on the addressee's age and status. Use honorific plural 'Ẹ' for elders and singular 'O' for peers."
      );
    }

    return {
      adjustedText,
      protocolsApplied,
      suggestions,
    };
  }

  /**
   * Apply Igbo register distinction: 'Ndewo' (formal) vs 'Kedu' (informal)
   * Requirements 14.6, 14.7: Recognize informal register 'Kedu' and formal register 'Ndewo',
   * and apply formal register when context indicates formal communication
   */
  private async applyIgboRegisterProtocol(
    text: string,
    context: CommunicationContext,
    clarificationNeeded: boolean
  ): Promise<{
    adjustedText: string;
    protocolsApplied: string[];
    suggestions: string[];
  }> {
    const protocolsApplied: string[] = [];
    const suggestions: string[] = [];
    let adjustedText = text;

    // Apply formal register transformation if context indicates formal communication
    if (context.situation === 'formal') {
      const prompt = `Transform the following Igbo text to use the formal register 'Ndewo' instead of informal 'Kedu' where appropriate.

Text: "${text}"

Instructions:
1. Replace informal greetings 'Kedu' with formal 'Ndewo'
2. Adjust any related informal expressions to formal equivalents
3. Maintain the natural flow and meaning of the text
4. Preserve all other aspects of the text

Return a JSON object with:
- adjustedText: the transformed text with formal register
- changes: array of specific changes made (e.g., "Changed 'Kedu' to 'Ndewo'")
- explanation: brief explanation of the register transformation

Example format:
{
  "adjustedText": "Ndewo, kedu ka ị mere?",
  "changes": ["Changed informal 'Kedu' to formal 'Ndewo'"],
  "explanation": "Applied formal register for professional/formal context"
}

Return only valid JSON, no additional text.`;

      try {
        const response = await this.bedrockService.invokeModel(prompt);
        const result = this.parseJSONResponse<any>(response, {});

        if (result.adjustedText && result.adjustedText !== text) {
          adjustedText = result.adjustedText;
          protocolsApplied.push('Igbo formal register (Ndewo)');
          
          if (result.explanation) {
            suggestions.push(result.explanation);
          }
          
          if (result.changes && Array.isArray(result.changes)) {
            suggestions.push(...result.changes);
          }
        } else if (!result.adjustedText) {
          // Invalid or empty response - provide guidance without transformation
          suggestions.push(
            "In formal Igbo contexts, use 'Ndewo' (formal greeting) instead of 'Kedu' (informal greeting) to show respect."
          );
        }
      } catch (error) {
        // On error, provide guidance without transformation
        suggestions.push(
          "In formal Igbo contexts, use 'Ndewo' (formal greeting) instead of 'Kedu' (informal greeting) to show respect."
        );
      }
    } else if (context.situation === 'informal') {
      // For informal contexts, 'Kedu' is appropriate
      suggestions.push(
        "The informal greeting 'Kedu' is appropriate for casual conversations in Igbo."
      );
    } else if (!context.situation || context.situation === 'greeting' || clarificationNeeded) {
      // Ambiguous context - provide guidance
      suggestions.push(
        "Igbo uses different registers based on formality. Use 'Ndewo' for formal contexts and 'Kedu' for informal conversations."
      );
    }

    return {
      adjustedText,
      protocolsApplied,
      suggestions,
    };
  }

  /**
   * Generate clarification prompt for ambiguous respect protocol context
   * Requirement 14.9: Prompt user to clarify relationship or situation when context is ambiguous
   */
  private generateContextClarificationPrompt(
    language: 'ha' | 'yo' | 'ig',
    context: CommunicationContext
  ): string {
    const languageNames = {
      ha: 'Hausa',
      yo: 'Yoruba',
      ig: 'Igbo',
    };

    const languageName = languageNames[language];
    const prompts: string[] = [];

    if (!context.addresseeRelationship || context.addresseeRelationship === 'unknown') {
      prompts.push(
        `Who are you addressing? (This helps apply appropriate ${languageName} respect protocols)`
      );
    }

    if (!context.situation) {
      prompts.push(
        `What is the context of this communication? (e.g., greeting, work-related, meal-related)`
      );
    }

    if (!context.setting || context.setting === 'unknown') {
      prompts.push(
        `What is the setting? (urban or rural - this affects cultural protocol application)`
      );
    }

    return prompts.join(' ');
  }

  /**
   * Calculate confidence score for protocol application
   * Requirement 14.8: Provide confidence scores indicating certainty of context detection
   */
  private calculateProtocolConfidence(
    context: CommunicationContext,
    protocolsApplied: string[]
  ): number {
    let confidence = context.confidence;

    // Reduce confidence if no protocols were applied despite having context
    if (protocolsApplied.length === 0 && context.addresseeRelationship !== 'unknown') {
      confidence *= 0.8;
    }

    // Increase confidence if protocols were successfully applied
    if (protocolsApplied.length > 0) {
      confidence = Math.min(1.0, confidence * 1.1);
    }

    return Math.round(confidence * 100) / 100;
  }

      /**
       * Detect abrupt Western-style greetings in rural Nigerian contexts
       * Requirements 16.1, 16.4: Generate HIGH severity alerts for brief greetings
       * that omit traditional extended exchanges and honorifics
       */
      async detectAbruptGreetings(
        text: string,
        language: string,
        context: CommunicationContext
      ): Promise<SensitivityAlert[]> {
        const alerts: SensitivityAlert[] = [];

        // Only check for Nigerian languages in rural contexts
        if (!['ha', 'yo', 'ig'].includes(language)) {
          return alerts;
        }

        // Focus on rural contexts where traditional greeting protocols are most important
        if (context.setting !== 'rural') {
          return alerts;
        }

        // Use Bedrock to analyze if the greeting is too brief or abrupt
        const prompt = `Analyze if the following greeting in ${this.getLanguageName(language)} is too brief or abrupt for rural Nigerian cultural norms:

    Text: "${text}"

    Context:
    - Language: ${this.getLanguageName(language)}
    - Setting: Rural Nigerian community
    - Addressee: ${context.addresseeRelationship || 'unknown'}

    Cultural Background:
    In rural Nigerian contexts, traditional greetings are extended exchanges that typically:
    1. Last several minutes, not just a few seconds
    2. Include inquiries about family members' well-being
    3. Ask about health, work, and daily activities
    4. Use appropriate honorifics for elders
    5. Follow a back-and-forth pattern with multiple responses

    Western-style brief greetings like "Hi", "Hello", or single-phrase greetings without family inquiries are considered abrupt and potentially disrespectful, especially when addressing elders.

    Analyze the text and determine:
    1. isAbrupt: Is this greeting too brief or abrupt for rural Nigerian norms? (boolean)
    2. reason: Specific explanation of why it's abrupt (if applicable)
    3. missingElements: What traditional elements are missing? (array of strings)
    4. alternatives: 2-3 examples of appropriate extended greeting patterns in ${this.getLanguageName(language)} (array of strings)

    Return a JSON object:
    {
      "isAbrupt": true/false,
      "reason": "explanation here",
      "missingElements": ["family inquiries", "extended exchange", "honorifics"],
      "alternatives": ["greeting example 1", "greeting example 2"]
    }

    Return only valid JSON, no additional text.`;

        try {
          const response = await this.bedrockService.invokeModel(prompt);
          const result = this.parseJSONResponse<any>(response, {});

          // Requirement 16.1: Generate alert for abrupt greetings
          if (result.isAbrupt === true) {
            // Requirement 16.4: Check for missing honorifics when addressing elders
            const severity = this.determineGreetingSeverity(context, result.missingElements);

            // Requirement 16.2: Explain that traditional greetings involve extended exchanges
            const reason = this.buildAbruptGreetingReason(
              language,
              context,
              result.reason,
              result.missingElements
            );

            // Requirement 16.3 & 16.5: Generate extended greeting patterns with family welfare inquiries
            const extendedPatterns = this.generateExtendedGreetingPatterns(language, context);
            
            // Combine AI-generated alternatives with structured extended patterns
            const alternatives = [
              ...extendedPatterns,
              ...(result.alternatives || [])
            ];

            alerts.push({
              id: randomUUID(),
              topic: 'Abrupt Western-style greeting',
              reason,
              severity,
              alternatives,
              position: { start: 0, end: text.length },
            });
          }
        } catch (error) {
          // On error, don't generate alerts - fail silently to avoid false positives
          console.error('Error detecting abrupt greetings:', error);
        }

        return alerts;
      }

      /**
       * Get human-readable language name
       */
      private getLanguageName(languageCode: string): string {
        const languageNames: Record<string, string> = {
          ha: 'Hausa',
          yo: 'Yoruba',
          ig: 'Igbo',
        };
        return languageNames[languageCode] || languageCode;
      }

      /**
       * Determine severity of abrupt greeting alert
       * Requirement 16.4: HIGH severity when honorifics are omitted for elders
       */
      private determineGreetingSeverity(
        context: CommunicationContext,
        missingElements: string[] = []
      ): 'LOW' | 'MEDIUM' | 'HIGH' {
        // HIGH severity if addressing an elder and missing honorifics
        if (context.addresseeRelationship === 'elder') {
          const missingHonorifics = missingElements.some(
            (element) =>
              element.toLowerCase().includes('honorific') ||
              element.toLowerCase().includes('respect')
          );
          if (missingHonorifics) {
            return 'HIGH';
          }
          // Even without explicit honorific mention, abrupt greetings to elders are HIGH severity
          return 'HIGH';
        }

        // MEDIUM severity for peers in rural contexts
        if (context.addresseeRelationship === 'peer') {
          return 'MEDIUM';
        }

        // Default to HIGH for rural contexts where relationship is unknown
        // (better to be cautious in traditional settings)
        return 'HIGH';
      }

      /**
       * Build comprehensive reason for abrupt greeting alert
       * Requirement 16.2: Explain that traditional greetings involve extended exchanges and family inquiries
       */
      private buildAbruptGreetingReason(
        language: string,
        context: CommunicationContext,
        aiReason: string,
        missingElements: string[] = []
      ): string {
        const languageName = this.getLanguageName(language);
        const parts: string[] = [];

        // Start with the AI-generated reason if available
        if (aiReason) {
          parts.push(aiReason);
        }

        // Add detailed cultural context about traditional greeting duration (Requirement 16.2)
        parts.push(
          `In rural ${languageName} contexts, traditional greetings are extended exchanges that typically last 2-5 minutes, not just a few seconds. These greetings involve multiple back-and-forth exchanges with inquiries about family members' well-being (spouse, children, parents, extended family), health, work, and daily activities.`
        );

        // Add specific guidance based on addressee relationship
        if (context.addresseeRelationship === 'elder') {
          parts.push(
            `When addressing elders, it is especially important to use appropriate honorifics and show respect through extended greeting protocols. Elder greetings require more time and formality, and rushing through them is considered highly disrespectful.`
          );
        }

        // Add information about missing elements if available
        if (missingElements.length > 0) {
          const elementsText = missingElements.join(', ');
          parts.push(`This greeting appears to be missing: ${elementsText}.`);
        }

        // Add general guidance about Western-style greetings
        parts.push(
          `Brief Western-style greetings (such as "Hi", "Hello", or single-phrase greetings) may be perceived as abrupt or disrespectful in traditional ${languageName} communities. Taking time for proper greetings demonstrates respect and builds trust.`
        );

        return parts.join(' ');
      }
      /**
       * Generate extended greeting pattern suggestions for Nigerian languages
       * Requirement 16.2: Explain traditional greeting duration
       * Requirement 16.3: Suggest alternative greeting patterns with family welfare inquiries
       * Requirement 16.5: Provide examples for Hausa, Yoruba, and Igbo
       */
      private generateExtendedGreetingPatterns(
        language: string,
        context: CommunicationContext
      ): string[] {
        const patterns: string[] = [];

        if (language === 'ha') {
          // Hausa extended greeting patterns
          patterns.push(
            `Sannu! Lafiya? (Hello! Are you well?) → Lafiya lau (Very well) → Ina gajiya? (How is the tiredness/work?) → Babu gajiya (No tiredness) → Ina iyali? (How is the family?) → Lafiya lau (They are well) → Ina mata? (How is your wife?) → Lafiya (She is well) → Ina yara? (How are the children?) → Lafiya (They are well) → Sannu da aiki (Greetings for your work)`
          );

          if (context.addresseeRelationship === 'elder') {
            patterns.push(
              `Sannu da zuwa! (Greetings on your arrival!) → Yauwa, sannu (Yes, greetings) → Ina kwana? (How did you sleep?) → Lafiya lau (Very well) → Ina gida? (How is the household?) → Lafiya (Well) → Ina mahaifinka? (How is your father?) → Lafiya (He is well) → Ina mahaifiyarka? (How is your mother?) → Lafiya (She is well) → Allah ya kara muku albarka (May God increase your blessings)`
            );
          }

          if (context.situation === 'work') {
            patterns.push(
              `Sannu da aiki! (Greetings for your work!) → Yauwa, sannu (Yes, greetings) → Ina aiki? (How is the work?) → Yana tafiya (It is going) → Ina iyali a gida? (How is the family at home?) → Lafiya lau (Very well) → Allah ya taimaka (May God help) → Amin (Amen)`
            );
          }

          if (context.situation === 'meal') {
            patterns.push(
              `Sannu da abinci! (Greetings for your food!) → Yauwa, sannu (Yes, greetings) → Abinci ya dadi? (Is the food sweet/good?) → Madalla (Excellent) → Ina iyali? (How is the family?) → Lafiya (They are well) → Allah ya bada arziki (May God provide sustenance)`
            );
          }
        } else if (language === 'yo') {
          // Yoruba extended greeting patterns
          patterns.push(
            `Ẹ káàárọ̀! (Good morning - honorific) → Káàárọ̀ (Good morning response) → Ẹ kú iṣẹ́ (Well done for your work) → À kú iṣẹ́ (Thank you) → Báwo ni ìdílé? (How is the family?) → Wọ́n wà (They are well) → Báwo ni aya rẹ? (How is your wife?) → Ó wà (She is well) → Àwọn ọmọ ńkọ́? (What about the children?) → Wọ́n wà dáadáa (They are very well)`
          );

          if (context.addresseeRelationship === 'elder') {
            patterns.push(
              `Ẹ káàárọ̀ o! (Good morning - honorific) → Káàárọ̀ (Response) → Ẹ kú òjúmọ́ (Well done for seeing the day) → À kú òjúmọ́ (Thank you) → Ẹ ṣe àlàáfíà? (Are you at peace?) → Àlàáfíà ni (We are at peace) → Báwo ni bàbá ńlá? (How is grandfather?) → Ó wà (He is well) → Báwo ni ìyá ńlá? (How is grandmother?) → Ó wà dáadáa (She is very well) → Olúwa á dá yín sí (May the Lord protect you)`
            );
          }

          patterns.push(
            `Ẹ káàsán! (Good afternoon - honorific) → Káàsán (Response) → Ẹ kú ọ̀sán (Well done for the afternoon) → À kú ọ̀sán (Thank you) → Ṣé àlàáfíà? (Is there peace?) → Àlàáfíà (Peace) → Báwo ni oko rẹ? (How is your husband?) → Ó wà (He is well) → Iṣẹ́ ńkọ́? (What about work?) → Ó ń lọ dáadáa (It is going well) → Ẹ ṣeun (Thank you)`
          );
        } else if (language === 'ig') {
          // Igbo extended greeting patterns
          if (context.situation === 'formal') {
            patterns.push(
              `Ndewo! (Formal greeting) → Ndewo (Response) → Kedu ka ị mere? (How are you?) → Adị m mma (I am well) → Kedu ka ezinụlọ gị mere? (How is your family?) → Ha dị mma (They are well) → Kedu ka nwunye gị mere? (How is your wife?) → Ọ dị mma (She is well) → Ụmụaka ńkọ́? (What about the children?) → Ha dị mma (They are well) → Ọrụ ńkọ́? (What about work?) → Ọ na-aga nke ọma (It is going well)`
            );

            if (context.addresseeRelationship === 'elder') {
              patterns.push(
                `Ndewo nna ochie! (Greetings elder father!) → Ndewo nwa m (Greetings my child) → Kedu ka ị dị? (How are you?) → Adị m mma (I am well) → Kedu ka ahụ ike gị dị? (How is your health?) → Ahụ ike m dị mma (My health is good) → Kedu ka ndị be gị mere? (How are your household?) → Ha dị mma (They are well) → Kedu ka nna gị ukwu mere? (How is your father?) → Ọ dị mma (He is well) → Chineke gozie gị (God bless you)`
              );
            }
          } else {
            // Informal patterns
            patterns.push(
              `Kedu? (How are you - informal) → Ọ dị mma (It is well) → Kedu ka ị mere? (How did you do?) → Adị m mma (I am well) → Ezinụlọ gị ńkọ́? (What about your family?) → Ha dị mma (They are well) → Ọrụ ńkọ́? (What about work?) → Ọ na-aga (It is going) → Ụmụaka ńkọ́? (What about the children?) → Ha dị mma (They are well)`
            );
          }

          patterns.push(
            `Ndewo! (Greeting) → Ndewo (Response) → I lụtala ọrụ? (Have you finished work?) → Ee, alụtala m (Yes, I have finished) → Kedu ka ụbọchị gị siri dị? (How was your day?) → Ọ dị mma (It was good) → Kedu ka di gị mere? (How is your husband?) → Ọ dị mma (He is well) → Kedu ka nne gị mere? (How is your mother?) → Ọ dị mma (She is well) → Daalu (Thank you)`
          );
        }

        return patterns;
      }
}
