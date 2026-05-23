/**
 * Error Handler Utility
 * Classifies errors and maps them to user-friendly messages
 * Validates Requirements: 11.1
 */

// User-facing error types
export type ErrorAction = 'RETRY' | 'QUEUE' | 'WAIT' | 'CONTACT_SUPPORT';
export type ErrorSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export interface UserFacingError {
  title: string;
  message: string;
  action: ErrorAction;
  severity: ErrorSeverity;
}

// Error classification types
export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export class SpeechRecognitionError extends Error {
  code: 'NO_SPEECH' | 'AUDIO_CAPTURE' | 'NETWORK' | 'NOT_ALLOWED';
  
  constructor(code: 'NO_SPEECH' | 'AUDIO_CAPTURE' | 'NETWORK' | 'NOT_ALLOWED', message: string) {
    super(message);
    this.name = 'SpeechRecognitionError';
    this.code = code;
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class LambdaError extends Error {
  type: 'TIMEOUT' | 'MEMORY_LIMIT' | 'COLD_START';
  
  constructor(type: 'TIMEOUT' | 'MEMORY_LIMIT' | 'COLD_START', message: string) {
    super(message);
    this.name = 'LambdaError';
    this.type = type;
  }
}

export class DynamoDBError extends Error {
  type: 'THROUGHPUT_EXCEEDED' | 'RESOURCE_NOT_FOUND' | 'VALIDATION';
  
  constructor(type: 'THROUGHPUT_EXCEEDED' | 'RESOURCE_NOT_FOUND' | 'VALIDATION', message: string) {
    super(message);
    this.name = 'DynamoDBError';
    this.type = type;
  }
}

export class BedrockError extends Error {
  type: 'RATE_LIMITING' | 'MODEL_UNAVAILABLE' | 'INVALID_PROMPT' | 'TOKEN_LIMIT';
  
  constructor(type: 'RATE_LIMITING' | 'MODEL_UNAVAILABLE' | 'INVALID_PROMPT' | 'TOKEN_LIMIT', message: string) {
    super(message);
    this.name = 'BedrockError';
    this.type = type;
  }
}

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

/**
 * ErrorHandler class
 * Provides static methods to classify and handle errors
 */
export class ErrorHandler {
  /**
   * Main error handling method
   * @param error - The error to handle
   * @param context - Context string describing where the error occurred
   * @returns UserFacingError object with user-friendly information
   */
  static handle(error: Error, context: string): UserFacingError {
    console.error(`Error in ${context}:`, error);
    
    // Network errors - offline detection, request queuing
    if (error instanceof NetworkError || error.message.includes('network') || error.message.includes('fetch')) {
      return {
        title: 'Connection Issue',
        message: 'Unable to connect. Your request will be processed when you\'re back online.',
        action: 'QUEUE',
        severity: 'WARNING',
      };
    }
    
    // Speech Recognition errors
    if (error instanceof SpeechRecognitionError) {
      return this.handleSpeechRecognitionError(error);
    }
    
    // Validation errors
    if (error instanceof ValidationError) {
      return {
        title: 'Invalid Input',
        message: error.message,
        action: 'RETRY',
        severity: 'ERROR',
      };
    }
    
    // Lambda errors
    if (error instanceof LambdaError) {
      return this.handleLambdaError(error);
    }
    
    // DynamoDB errors
    if (error instanceof DynamoDBError) {
      return this.handleDynamoDBError(error);
    }
    
    // Bedrock errors
    if (error instanceof BedrockError) {
      return this.handleBedrockError(error);
    }
    
    // Rate limit errors
    if (error instanceof RateLimitError) {
      return {
        title: 'Too Many Requests',
        message: 'Please wait a moment before trying again.',
        action: 'WAIT',
        severity: 'WARNING',
      };
    }
    
    // Generic error fallback
    return {
      title: 'Something Went Wrong',
      message: 'We encountered an unexpected error. Please try again.',
      action: 'RETRY',
      severity: 'ERROR',
    };
  }
  
  /**
   * Handle speech recognition specific errors
   */
  private static handleSpeechRecognitionError(error: SpeechRecognitionError): UserFacingError {
    switch (error.code) {
      case 'NO_SPEECH':
        return {
          title: 'No Speech Detected',
          message: 'We didn\'t hear anything. Please try speaking again.',
          action: 'RETRY',
          severity: 'INFO',
        };
      
      case 'AUDIO_CAPTURE':
        return {
          title: 'Microphone Issue',
          message: 'Unable to access your microphone. Please check your device settings.',
          action: 'CONTACT_SUPPORT',
          severity: 'ERROR',
        };
      
      case 'NETWORK':
        return {
          title: 'Connection Issue',
          message: 'Speech recognition is unavailable. Please check your connection or try typing instead.',
          action: 'RETRY',
          severity: 'WARNING',
        };
      
      case 'NOT_ALLOWED':
        return {
          title: 'Permission Denied',
          message: 'Microphone access was denied. Please enable microphone permissions in your browser settings.',
          action: 'CONTACT_SUPPORT',
          severity: 'ERROR',
        };
      
      default:
        return {
          title: 'Speech Recognition Error',
          message: 'Unable to process speech. Please try again or use text input.',
          action: 'RETRY',
          severity: 'ERROR',
        };
    }
  }
  
  /**
   * Handle Lambda specific errors
   */
  private static handleLambdaError(error: LambdaError): UserFacingError {
    switch (error.type) {
      case 'TIMEOUT':
        return {
          title: 'Request Timeout',
          message: 'The translation is taking longer than expected. Please try again.',
          action: 'RETRY',
          severity: 'WARNING',
        };
      
      case 'MEMORY_LIMIT':
        return {
          title: 'Processing Error',
          message: 'Unable to process your request. Try with shorter text.',
          action: 'RETRY',
          severity: 'ERROR',
        };
      
      case 'COLD_START':
        return {
          title: 'Starting Up',
          message: 'The service is warming up. This will only take a moment.',
          action: 'WAIT',
          severity: 'INFO',
        };
      
      default:
        return {
          title: 'Service Error',
          message: 'Unable to complete your request. Please try again.',
          action: 'RETRY',
          severity: 'ERROR',
        };
    }
  }
  
  /**
   * Handle DynamoDB specific errors
   */
  private static handleDynamoDBError(error: DynamoDBError): UserFacingError {
    switch (error.type) {
      case 'THROUGHPUT_EXCEEDED':
        return {
          title: 'Service Busy',
          message: 'The service is experiencing high traffic. Please wait a moment and try again.',
          action: 'WAIT',
          severity: 'WARNING',
        };
      
      case 'RESOURCE_NOT_FOUND':
        return {
          title: 'Data Not Found',
          message: 'The requested information could not be found.',
          action: 'CONTACT_SUPPORT',
          severity: 'ERROR',
        };
      
      case 'VALIDATION':
        return {
          title: 'Invalid Data',
          message: 'The data format is invalid. Please check your input and try again.',
          action: 'RETRY',
          severity: 'ERROR',
        };
      
      default:
        return {
          title: 'Database Error',
          message: 'Unable to save or retrieve data. Please try again.',
          action: 'RETRY',
          severity: 'ERROR',
        };
    }
  }
  
  /**
   * Handle Bedrock specific errors
   */
  private static handleBedrockError(error: BedrockError): UserFacingError {
    switch (error.type) {
      case 'RATE_LIMITING':
        return {
          title: 'Too Many Requests',
          message: 'We\'re processing a lot of translations right now. Please wait a moment.',
          action: 'WAIT',
          severity: 'WARNING',
        };
      
      case 'MODEL_UNAVAILABLE':
        return {
          title: 'Service Unavailable',
          message: 'The translation service is temporarily unavailable. Please try again shortly.',
          action: 'RETRY',
          severity: 'ERROR',
        };
      
      case 'INVALID_PROMPT':
        return {
          title: 'Invalid Input',
          message: 'Unable to process your text. Please check for special characters or formatting issues.',
          action: 'RETRY',
          severity: 'ERROR',
        };
      
      case 'TOKEN_LIMIT':
        return {
          title: 'Text Too Long',
          message: 'Your text exceeds the maximum length. Please shorten it and try again.',
          action: 'RETRY',
          severity: 'ERROR',
        };
      
      default:
        return {
          title: 'Translation Error',
          message: 'Unable to complete the translation. Please try again.',
          action: 'RETRY',
          severity: 'ERROR',
        };
    }
  }
}
