import { DynamoDBService } from './dynamodb.service';
import { BedrockService } from './bedrock.service';
import { PIIDetectionService, PIIDetectionResult } from './pii-detection.service';
import { randomUUID } from 'crypto';

export interface Translation {
  id: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  timestamp: number;
  confidence: number;
}

export interface TranslationRecord extends Translation {
  PK: string;
  SK: string;
  userId: string;
  TTL: number;
  piiRedacted?: boolean;
}

export interface TranslationWithPII extends Translation {
  piiDetection?: PIIDetectionResult;
}

export class TranslationService {
  private dynamoDBService: DynamoDBService;
  private bedrockService: BedrockService;
  private piiDetectionService: PIIDetectionService;
  private translationsTableName: string;

  constructor(dynamoDBService: DynamoDBService, bedrockService: BedrockService) {
    this.dynamoDBService = dynamoDBService;
    this.bedrockService = bedrockService;
    this.piiDetectionService = new PIIDetectionService();
    this.translationsTableName = process.env.TRANSLATIONS_TABLE_NAME || 'lingolocal-translations';
  }

  /**
   * Translate text from source language to target language using Amazon Bedrock
   */
  async translate(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<Translation> {
    // Input validation
    if (!text || text.trim().length === 0) {
      throw new Error('Text cannot be empty');
    }

    if (text.length > 5000) {
      throw new Error('Text exceeds maximum length of 5000 characters');
    }

    if (!sourceLanguage || !targetLanguage) {
      throw new Error('Source and target languages are required');
    }

    // Create translation prompt for Bedrock
    const prompt = `Translate the following text from ${sourceLanguage} to ${targetLanguage}. Provide only the translation without any additional explanation or commentary.\n\nText: ${text}`;

    try {
      // Invoke Bedrock for translation
      const translatedText = await this.bedrockService.invokeModel(prompt);

      // Create translation object
      const translation: Translation = {
        id: randomUUID(),
        originalText: text,
        translatedText: translatedText.trim(),
        sourceLanguage,
        targetLanguage,
        timestamp: Date.now(),
        confidence: 0.85, // Default confidence score
      };

      return translation;
    } catch (error) {
      console.error('Translation failed:', error);
      throw new Error(`Translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Detect PII in translation text
   * Requirement 12.3: PII detection
   */
  detectPII(text: string, language: string): PIIDetectionResult {
    return this.piiDetectionService.detectPII(text, language);
  }

  /**
   * Store translation in DynamoDB with 90-day TTL
   * Requirement 12.3: PII filtering without user consent
   * 
   * @param translation - Translation to store
   * @param userConsent - Whether user has consented to storing PII
   */
  async storeTranslation(
    translation: Translation & { userId: string },
    userConsent: boolean = false
  ): Promise<void> {
    const { id, originalText, translatedText, sourceLanguage, targetLanguage, timestamp, confidence, userId } = translation;

    // Detect PII in both original and translated text
    const originalPII = this.piiDetectionService.detectPII(originalText, sourceLanguage);
    const translatedPII = this.piiDetectionService.detectPII(translatedText, targetLanguage);

    // Determine if we need to redact PII
    const requiresConsent = 
      this.piiDetectionService.requiresConsent(originalPII) ||
      this.piiDetectionService.requiresConsent(translatedPII);

    let finalOriginalText = originalText;
    let finalTranslatedText = translatedText;
    let piiRedacted = false;

    // If PII detected and no consent, redact it
    if (requiresConsent && !userConsent) {
      finalOriginalText = originalPII.redactedText;
      finalTranslatedText = translatedPII.redactedText;
      piiRedacted = true;
      console.log('PII redacted from translation before storage:', { id, userId });
    }

    // Calculate TTL (90 days from now)
    const ttl = Math.floor(Date.now() / 1000) + (90 * 24 * 60 * 60);

    // Create DynamoDB record
    const record: TranslationRecord = {
      PK: `USER#${userId}`,
      SK: `TRANSLATION#${timestamp}`,
      id,
      originalText: finalOriginalText,
      translatedText: finalTranslatedText,
      sourceLanguage,
      targetLanguage,
      timestamp,
      confidence,
      userId,
      TTL: ttl,
      piiRedacted,
    };

    try {
      await this.dynamoDBService.putItem(this.translationsTableName, record);
      console.log('Translation stored successfully:', { id, userId, piiRedacted });
    } catch (error) {
      console.error('Failed to store translation:', error);
      throw new Error(`Failed to store translation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
