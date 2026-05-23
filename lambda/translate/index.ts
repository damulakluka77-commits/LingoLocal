import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { TranslationService } from './services/translation.service';
import { DynamoDBService } from './services/dynamodb.service';
import { BedrockService } from './services/bedrock.service';
import { CulturalAnalysisService, CulturalContextCard, SensitivityAlert } from './services/cultural-analysis.service';
import { LexiconService } from './services/lexicon.service';
import { createLogger } from './utils/logger';

// Environment variable validation at module load time
const validateEnvironment = () => {
  const warnings: string[] = [];
  
  if (!process.env.AWS_REGION) {
    warnings.push('AWS_REGION not set, using fallback region');
  }
  
  if (!process.env.TRANSLATIONS_TABLE && !process.env.TRANSLATIONS_TABLE_NAME) {
    warnings.push('TRANSLATIONS_TABLE/TRANSLATIONS_TABLE_NAME not set, using fallback');
  }
  
  if (warnings.length > 0) {
    console.warn(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      message: 'Environment variable validation warnings',
      warnings,
      environment: {
        AWS_REGION: process.env.AWS_REGION || 'NOT_SET',
        TRANSLATIONS_TABLE: process.env.TRANSLATIONS_TABLE || 'NOT_SET',
        TRANSLATIONS_TABLE_NAME: process.env.TRANSLATIONS_TABLE_NAME || 'NOT_SET',
        BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID || 'NOT_SET',
      },
    }));
  }
};

// Validate environment on cold start
validateEnvironment();

interface TranslationRequest {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  userId?: string;
  piiConsent?: boolean; // User consent for storing PII
}

// Error codes for structured error responses
enum ErrorCode {
  BEDROCK_UNAVAILABLE = 'BEDROCK_UNAVAILABLE',
  TIMEOUT = 'TIMEOUT',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

interface TranslationResponse {
  translation: {
    id: string;
    originalText: string;
    translatedText: string;
    sourceLanguage: string;
    targetLanguage: string;
    timestamp: number;
    confidence: number;
  };
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  piiDetected?: boolean; // Indicates if PII was detected
  piiMatches?: Array<{
    type: string;
    confidence: number;
  }>; // Summary of PII matches (without actual values for security)
}

export const handler = async (
  event: APIGatewayProxyEventV2,
  context?: any
): Promise<APIGatewayProxyResultV2> => {
  const startTime = Date.now();
  const logger = createLogger(event);
  
  // Get Lambda timeout from context (default to 60 seconds if not available)
  const lambdaTimeout = context?.getRemainingTimeInMillis ? context.getRemainingTimeInMillis() : 60000;
  const timeoutThreshold = lambdaTimeout - 5000; // Reserve 5 seconds before timeout
  
  // Log Lambda execution context
  logger.info('Lambda execution started', {
    functionName: context?.functionName || process.env.AWS_LAMBDA_FUNCTION_NAME,
    functionVersion: context?.functionVersion || 'unknown',
    memoryLimitInMB: context?.memoryLimitInMB || 'unknown',
    awsRequestId: context?.awsRequestId || event.requestContext?.requestId,
    remainingTimeMs: lambdaTimeout,
    invokedFunctionArn: context?.invokedFunctionArn || 'unknown',
    logGroupName: context?.logGroupName || 'unknown',
    logStreamName: context?.logStreamName || 'unknown',
    environment: {
      AWS_REGION: process.env.AWS_REGION || 'NOT_SET',
      BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID || 'NOT_SET',
      AWS_EXECUTION_ENV: process.env.AWS_EXECUTION_ENV || 'NOT_SET',
    },
  });
  
  logger.logRequestStart(
    event.requestContext.http.method,
    event.requestContext.http.path,
    event.body ? JSON.parse(event.body) : undefined
  );

  // Helper function to check if approaching timeout
  const isApproachingTimeout = () => {
    const elapsed = Date.now() - startTime;
    return elapsed > timeoutThreshold;
  };

  // Helper function to create error response
  const createErrorResponse = (
    statusCode: number,
    errorCode: ErrorCode,
    message: string,
    details?: any
  ): APIGatewayProxyResultV2 => {
    return {
      statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        error: errorCode,
        message,
        details,
        requestId: context?.awsRequestId,
      }),
    };
  };

  try {
    // Parse request body
    const request: TranslationRequest = JSON.parse(event.body || '{}');

    logger.info('Translation request received', {
      sourceLanguage: request.sourceLanguage,
      targetLanguage: request.targetLanguage,
      textLength: request.text?.length,
    });

    // Validate input
    if (!request.text || !request.sourceLanguage || !request.targetLanguage) {
      logger.warn('Validation failed: Missing required fields');
      return createErrorResponse(
        400,
        ErrorCode.VALIDATION_ERROR,
        'Missing required fields: text, sourceLanguage, targetLanguage'
      );
    }

    // Validate text length
    if (request.text.length > 5000) {
      logger.warn('Validation failed: Text exceeds maximum length', {
        textLength: request.text.length,
        maxLength: 5000,
      });
      return createErrorResponse(
        400,
        ErrorCode.VALIDATION_ERROR,
        'Text exceeds maximum length of 5000 characters'
      );
    }

    // Check timeout before initializing services
    if (isApproachingTimeout()) {
      logger.warn('Approaching timeout before service initialization');
      return createErrorResponse(
        504,
        ErrorCode.TIMEOUT,
        'Request timeout: Lambda function approaching execution time limit'
      );
    }

    // Initialize services
    const dynamoDBService = new DynamoDBService();
    const bedrockService = new BedrockService();
    const translationService = new TranslationService(dynamoDBService, bedrockService);
    const lexiconService = new LexiconService(dynamoDBService);
    const culturalAnalysisService = new CulturalAnalysisService(bedrockService, lexiconService);

    logger.info('Services initialized, starting translation');

    // Check timeout before translation
    if (isApproachingTimeout()) {
      logger.warn('Approaching timeout before translation');
      return createErrorResponse(
        504,
        ErrorCode.TIMEOUT,
        'Request timeout: Insufficient time remaining for translation'
      );
    }

    // Perform translation
    const translation = await translationService.translate(
      request.text,
      request.sourceLanguage,
      request.targetLanguage
    );

    logger.info('Translation completed', {
      translationId: translation.id,
      confidence: translation.confidence,
    });

    // Check timeout before cultural analysis
    if (isApproachingTimeout()) {
      logger.warn('Approaching timeout before cultural analysis');
      return createErrorResponse(
        504,
        ErrorCode.TIMEOUT,
        'Request timeout: Translation completed but cultural analysis skipped'
      );
    }

    // Analyze cultural context
    const culturalAnalysis = await culturalAnalysisService.analyze(
      request.text,
      translation.translatedText,
      request.sourceLanguage,
      request.targetLanguage
    );

    // Log reasoning steps for cultural analysis (Requirement 9.6)
    logger.logReasoningSteps(culturalAnalysis.reasoningSteps);

    logger.info('Cultural analysis completed', {
      culturalCardsCount: culturalAnalysis.culturalCards.length,
      sensitivityAlertsCount: culturalAnalysis.sensitivityAlerts.length,
      confidence: culturalAnalysis.confidence,
    });

    // Detect PII in both original and translated text
    const originalPII = translationService.detectPII(request.text, request.sourceLanguage);
    const translatedPII = translationService.detectPII(translation.translatedText, request.targetLanguage);
    
    const piiDetected = originalPII.hasPII || translatedPII.hasPII;
    const requiresConsent = 
      translationService['piiDetectionService'].requiresConsent(originalPII) ||
      translationService['piiDetectionService'].requiresConsent(translatedPII);

    if (piiDetected) {
      logger.info('PII detected in translation', {
        requiresConsent,
        matchCount: originalPII.matches.length + translatedPII.matches.length,
      });
    }

    // Store translation with PII handling
    // If PII detected and no consent, it will be redacted before storage
    await translationService.storeTranslation(
      {
        ...translation,
        userId: request.userId || 'anonymous',
      },
      request.piiConsent || false
    );

    logger.info('Translation stored successfully');

    // Prepare PII summary for response (don't send actual PII values)
    const piiMatches = piiDetected
      ? [...originalPII.matches, ...translatedPII.matches].map(match => ({
          type: match.type,
          confidence: match.confidence,
        }))
      : undefined;

    const response: TranslationResponse = {
      translation,
      culturalCards: culturalAnalysis.culturalCards,
      sensitivityAlerts: culturalAnalysis.sensitivityAlerts,
      piiDetected: requiresConsent, // Only flag if high-confidence PII
      piiMatches,
    };

    const duration = Date.now() - startTime;
    logger.logRequestComplete(200, duration);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(response),
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    
    // Determine error type and code
    let errorCode = ErrorCode.INTERNAL_ERROR;
    let statusCode = 500;
    let errorMessage = 'Translation failed';
    
    if (error instanceof Error) {
      const errorName = error.name;
      const errorMsg = error.message.toLowerCase();
      
      // Check for Bedrock-specific errors
      if (errorName === 'AccessDeniedException' || errorMsg.includes('access denied')) {
        errorCode = ErrorCode.PERMISSION_DENIED;
        statusCode = 403;
        errorMessage = 'Permission denied: Unable to access translation service';
        
        // Log detailed Bedrock configuration for debugging
        logger.error('Bedrock permission denied', error, {
          bedrockConfig: {
            region: process.env.AWS_REGION || 'NOT_SET',
            modelId: process.env.BEDROCK_MODEL_ID || 'NOT_SET',
          },
          lambdaContext: {
            functionArn: context?.invokedFunctionArn || 'unknown',
            executionEnv: process.env.AWS_EXECUTION_ENV || 'unknown',
          },
        });
      } else if (
        errorName === 'ResourceNotFoundException' ||
        errorMsg.includes('resource not found') ||
        errorMsg.includes('model not found')
      ) {
        errorCode = ErrorCode.BEDROCK_UNAVAILABLE;
        statusCode = 503;
        errorMessage = 'Translation service unavailable: Model not accessible';
        
        // Log detailed Bedrock configuration
        logger.error('Bedrock resource not found', error, {
          bedrockConfig: {
            region: process.env.AWS_REGION || 'NOT_SET',
            modelId: process.env.BEDROCK_MODEL_ID || 'NOT_SET',
          },
        });
      } else if (
        errorName === 'ThrottlingException' ||
        errorMsg.includes('throttl') ||
        errorMsg.includes('rate limit')
      ) {
        errorCode = ErrorCode.BEDROCK_UNAVAILABLE;
        statusCode = 429;
        errorMessage = 'Translation service temporarily unavailable: Rate limit exceeded';
      } else if (errorMsg.includes('timeout') || errorMsg.includes('timed out')) {
        errorCode = ErrorCode.TIMEOUT;
        statusCode = 504;
        errorMessage = 'Translation request timed out';
      }
    }
    
    // Log critical error with full context (Requirement 11.5)
    logger.error(
      'Translation request failed',
      error instanceof Error ? error : new Error(String(error)),
      {
        errorCode,
        duration,
        body: event.body,
        requestId: context?.awsRequestId,
        remainingTimeMs: context?.getRemainingTimeInMillis ? context.getRemainingTimeInMillis() : 'unknown',
      }
    );

    logger.logRequestComplete(statusCode, duration);

    return createErrorResponse(
      statusCode,
      errorCode,
      errorMessage,
      {
        technicalDetails: error instanceof Error ? error.message : String(error),
      }
    );
  }
};
