/**
 * Tests for ErrorHandler utility
 * Validates Requirements: 11.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ErrorHandler,
  NetworkError,
  SpeechRecognitionError,
  ValidationError,
  LambdaError,
  DynamoDBError,
  BedrockError,
  RateLimitError,
  type UserFacingError,
} from './error-handler';

describe('ErrorHandler', () => {
  beforeEach(() => {
    // Clear console.error mock
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('Network Errors', () => {
    it('should handle NetworkError with QUEUE action', () => {
      const error = new NetworkError('Connection failed');
      const result = ErrorHandler.handle(error, 'translation');

      expect(result.title).toBe('Connection Issue');
      expect(result.action).toBe('QUEUE');
      expect(result.severity).toBe('WARNING');
      expect(result.message).toContain('back online');
    });

    it('should detect network errors from error messages', () => {
      const error = new Error('network timeout');
      const result = ErrorHandler.handle(error, 'api call');

      expect(result.action).toBe('QUEUE');
      expect(result.severity).toBe('WARNING');
    });

    it('should detect fetch errors', () => {
      const error = new Error('fetch failed');
      const result = ErrorHandler.handle(error, 'api call');

      expect(result.action).toBe('QUEUE');
    });
  });

  describe('Speech Recognition Errors', () => {
    it('should handle NO_SPEECH error', () => {
      const error = new SpeechRecognitionError('NO_SPEECH', 'No speech detected');
      const result = ErrorHandler.handle(error, 'speech input');

      expect(result.title).toBe('No Speech Detected');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('INFO');
    });

    it('should handle AUDIO_CAPTURE error', () => {
      const error = new SpeechRecognitionError('AUDIO_CAPTURE', 'Microphone unavailable');
      const result = ErrorHandler.handle(error, 'speech input');

      expect(result.title).toBe('Microphone Issue');
      expect(result.action).toBe('CONTACT_SUPPORT');
      expect(result.severity).toBe('ERROR');
      expect(result.message).toContain('microphone');
    });

    it('should handle NETWORK error', () => {
      const error = new SpeechRecognitionError('NETWORK', 'Speech API unavailable');
      const result = ErrorHandler.handle(error, 'speech input');

      expect(result.title).toBe('Connection Issue');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('WARNING');
    });

    it('should handle NOT_ALLOWED error', () => {
      const error = new SpeechRecognitionError('NOT_ALLOWED', 'Permission denied');
      const result = ErrorHandler.handle(error, 'speech input');

      expect(result.title).toBe('Permission Denied');
      expect(result.action).toBe('CONTACT_SUPPORT');
      expect(result.severity).toBe('ERROR');
      expect(result.message).toContain('permissions');
    });
  });

  describe('Validation Errors', () => {
    it('should handle ValidationError with RETRY action', () => {
      const error = new ValidationError('Text is too long');
      const result = ErrorHandler.handle(error, 'input validation');

      expect(result.title).toBe('Invalid Input');
      expect(result.message).toBe('Text is too long');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('ERROR');
    });

    it('should preserve custom validation messages', () => {
      const customMessage = 'Language pair not supported';
      const error = new ValidationError(customMessage);
      const result = ErrorHandler.handle(error, 'validation');

      expect(result.message).toBe(customMessage);
    });
  });

  describe('Lambda Errors', () => {
    it('should handle TIMEOUT error', () => {
      const error = new LambdaError('TIMEOUT', 'Function timeout');
      const result = ErrorHandler.handle(error, 'lambda execution');

      expect(result.title).toBe('Request Timeout');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('WARNING');
    });

    it('should handle MEMORY_LIMIT error', () => {
      const error = new LambdaError('MEMORY_LIMIT', 'Out of memory');
      const result = ErrorHandler.handle(error, 'lambda execution');

      expect(result.title).toBe('Processing Error');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('ERROR');
      expect(result.message).toContain('shorter text');
    });

    it('should handle COLD_START error', () => {
      const error = new LambdaError('COLD_START', 'Function warming up');
      const result = ErrorHandler.handle(error, 'lambda execution');

      expect(result.title).toBe('Starting Up');
      expect(result.action).toBe('WAIT');
      expect(result.severity).toBe('INFO');
    });
  });

  describe('DynamoDB Errors', () => {
    it('should handle THROUGHPUT_EXCEEDED error', () => {
      const error = new DynamoDBError('THROUGHPUT_EXCEEDED', 'Capacity exceeded');
      const result = ErrorHandler.handle(error, 'database operation');

      expect(result.title).toBe('Service Busy');
      expect(result.action).toBe('WAIT');
      expect(result.severity).toBe('WARNING');
    });

    it('should handle RESOURCE_NOT_FOUND error', () => {
      const error = new DynamoDBError('RESOURCE_NOT_FOUND', 'Table not found');
      const result = ErrorHandler.handle(error, 'database operation');

      expect(result.title).toBe('Data Not Found');
      expect(result.action).toBe('CONTACT_SUPPORT');
      expect(result.severity).toBe('ERROR');
    });

    it('should handle VALIDATION error', () => {
      const error = new DynamoDBError('VALIDATION', 'Invalid item');
      const result = ErrorHandler.handle(error, 'database operation');

      expect(result.title).toBe('Invalid Data');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('ERROR');
    });
  });

  describe('Bedrock Errors', () => {
    it('should handle RATE_LIMITING error', () => {
      const error = new BedrockError('RATE_LIMITING', 'Rate limit exceeded');
      const result = ErrorHandler.handle(error, 'bedrock call');

      expect(result.title).toBe('Too Many Requests');
      expect(result.action).toBe('WAIT');
      expect(result.severity).toBe('WARNING');
    });

    it('should handle MODEL_UNAVAILABLE error', () => {
      const error = new BedrockError('MODEL_UNAVAILABLE', 'Model not available');
      const result = ErrorHandler.handle(error, 'bedrock call');

      expect(result.title).toBe('Service Unavailable');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('ERROR');
    });

    it('should handle INVALID_PROMPT error', () => {
      const error = new BedrockError('INVALID_PROMPT', 'Prompt validation failed');
      const result = ErrorHandler.handle(error, 'bedrock call');

      expect(result.title).toBe('Invalid Input');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('ERROR');
    });

    it('should handle TOKEN_LIMIT error', () => {
      const error = new BedrockError('TOKEN_LIMIT', 'Token limit exceeded');
      const result = ErrorHandler.handle(error, 'bedrock call');

      expect(result.title).toBe('Text Too Long');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('ERROR');
      expect(result.message).toContain('maximum length');
    });
  });

  describe('Rate Limit Errors', () => {
    it('should handle RateLimitError with WAIT action', () => {
      const error = new RateLimitError('Too many requests');
      const result = ErrorHandler.handle(error, 'api call');

      expect(result.title).toBe('Too Many Requests');
      expect(result.action).toBe('WAIT');
      expect(result.severity).toBe('WARNING');
    });
  });

  describe('Generic Errors', () => {
    it('should handle unknown errors with generic message', () => {
      const error = new Error('Unknown error');
      const result = ErrorHandler.handle(error, 'unknown operation');

      expect(result.title).toBe('Something Went Wrong');
      expect(result.action).toBe('RETRY');
      expect(result.severity).toBe('ERROR');
      expect(result.message).toContain('unexpected error');
    });
  });

  describe('Error Logging', () => {
    it('should log errors to console', () => {
      const consoleSpy = vi.spyOn(console, 'error');
      const error = new Error('Test error');
      const context = 'test context';

      ErrorHandler.handle(error, context);

      expect(consoleSpy).toHaveBeenCalledWith(
        `Error in ${context}:`,
        error
      );
    });
  });

  describe('Error Classification', () => {
    it('should classify errors by severity correctly', () => {
      const infoError = new SpeechRecognitionError('NO_SPEECH', 'No speech');
      const warningError = new NetworkError('Connection lost');
      const errorError = new ValidationError('Invalid input');
      const criticalError = new DynamoDBError('RESOURCE_NOT_FOUND', 'Table missing');

      expect(ErrorHandler.handle(infoError, 'test').severity).toBe('INFO');
      expect(ErrorHandler.handle(warningError, 'test').severity).toBe('WARNING');
      expect(ErrorHandler.handle(errorError, 'test').severity).toBe('ERROR');
    });

    it('should provide appropriate actions for different error types', () => {
      const retryError = new ValidationError('Invalid');
      const queueError = new NetworkError('Offline');
      const waitError = new RateLimitError('Rate limit');
      const supportError = new SpeechRecognitionError('NOT_ALLOWED', 'Permission denied');

      expect(ErrorHandler.handle(retryError, 'test').action).toBe('RETRY');
      expect(ErrorHandler.handle(queueError, 'test').action).toBe('QUEUE');
      expect(ErrorHandler.handle(waitError, 'test').action).toBe('WAIT');
      expect(ErrorHandler.handle(supportError, 'test').action).toBe('CONTACT_SUPPORT');
    });
  });

  describe('User-Friendly Messages', () => {
    it('should provide clear, actionable messages', () => {
      const error = new ValidationError('Text exceeds maximum length');
      const result = ErrorHandler.handle(error, 'validation');

      expect(result.message).toBeTruthy();
      expect(result.message.length).toBeGreaterThan(10);
      expect(result.title).toBeTruthy();
    });

    it('should not expose technical details in user messages', () => {
      const error = new Error('Internal server error: stack trace...');
      const result = ErrorHandler.handle(error, 'api');

      expect(result.message).not.toContain('stack trace');
      expect(result.message).not.toContain('Internal server error');
    });
  });
});
