import { DynamoDBService } from './dynamodb.service';

export interface CulturalContext {
  phrase: string;
  sourceLanguage: string;
  targetLanguage: string;
  literalTranslation: string;
  culturalMeaning: string;
  usageContext: string;
  examples: string[];
  type: 'PROVERB' | 'IDIOM' | 'CUSTOM';
  category: string;
  confidence: number;
}

export interface CulturalLexiconRecord extends CulturalContext {
  PK: string;
  SK: string;
  id: string;
  usageCount: number;
  lastAccessed: number;
  createdAt: number;
  updatedAt: number;
}

export class LexiconService {
  private dynamoDBService: DynamoDBService;
  private lexiconTableName: string;

  constructor(dynamoDBService: DynamoDBService) {
    this.dynamoDBService = dynamoDBService;
    this.lexiconTableName = process.env.CULTURAL_LEXICON_TABLE_NAME || 'lingolocal-cultural-lexicon';
  }

  /**
   * Normalize phrase for consistent lookup
   */
  private normalizePhrase(phrase: string): string {
    return phrase.toLowerCase().trim().replace(/\s+/g, ' ');
  }

  /**
   * Get cultural context for a phrase from the lexicon
   */
  async getContext(
    phrase: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<CulturalContext | null> {
    const normalizedPhrase = this.normalizePhrase(phrase);
    const key = {
      PK: `PHRASE#${normalizedPhrase}`,
      SK: `LANG#${sourceLanguage}#${targetLanguage}`,
    };

    try {
      const record = await this.dynamoDBService.getItem<CulturalLexiconRecord>(
        this.lexiconTableName,
        key
      );

      if (record) {
        // Update usage count and last accessed timestamp
        await this.incrementUsageCount(normalizedPhrase, sourceLanguage, targetLanguage);

        console.log('Cultural context retrieved from lexicon:', { phrase, sourceLanguage, targetLanguage });

        return {
          phrase: record.phrase,
          sourceLanguage: record.sourceLanguage,
          targetLanguage: record.targetLanguage,
          literalTranslation: record.literalTranslation,
          culturalMeaning: record.culturalMeaning,
          usageContext: record.usageContext,
          examples: record.examples,
          type: record.type,
          category: record.category,
          confidence: record.confidence,
        };
      }

      console.log('Cultural context not found in lexicon:', { phrase, sourceLanguage, targetLanguage });
      return null;
    } catch (error) {
      console.error('Failed to retrieve cultural context:', error);
      throw new Error(`Failed to retrieve cultural context: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Store new cultural context entry in the lexicon
   */
  async storeContext(context: CulturalContext): Promise<void> {
    const normalizedPhrase = this.normalizePhrase(context.phrase);
    const now = Date.now();

    const record: CulturalLexiconRecord = {
      PK: `PHRASE#${normalizedPhrase}`,
      SK: `LANG#${context.sourceLanguage}#${context.targetLanguage}`,
      id: `${normalizedPhrase}-${context.sourceLanguage}-${context.targetLanguage}`,
      phrase: context.phrase,
      sourceLanguage: context.sourceLanguage,
      targetLanguage: context.targetLanguage,
      literalTranslation: context.literalTranslation,
      culturalMeaning: context.culturalMeaning,
      usageContext: context.usageContext,
      examples: context.examples,
      type: context.type,
      category: context.category,
      confidence: context.confidence,
      usageCount: 1,
      lastAccessed: now,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await this.dynamoDBService.putItem(this.lexiconTableName, record);
      console.log('Cultural context stored in lexicon:', { phrase: context.phrase, sourceLanguage: context.sourceLanguage, targetLanguage: context.targetLanguage });
    } catch (error) {
      console.error('Failed to store cultural context:', error);
      throw new Error(`Failed to store cultural context: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Increment usage count for caching decisions
   */
  private async incrementUsageCount(
    normalizedPhrase: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<void> {
    // Note: In production, this should use UpdateItem with atomic counter increment
    // For now, we'll implement a simple get-modify-put pattern
    const key = {
      PK: `PHRASE#${normalizedPhrase}`,
      SK: `LANG#${sourceLanguage}#${targetLanguage}`,
    };

    try {
      const record = await this.dynamoDBService.getItem<CulturalLexiconRecord>(
        this.lexiconTableName,
        key
      );

      if (record) {
        record.usageCount = (record.usageCount || 0) + 1;
        record.lastAccessed = Date.now();
        record.updatedAt = Date.now();

        await this.dynamoDBService.putItem(this.lexiconTableName, record);
      }
    } catch (error) {
      // Don't fail the main operation if usage count update fails
      console.warn('Failed to increment usage count:', error);
    }
  }
}
