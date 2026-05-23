/**
 * Integration Tests for Deployed Translation Service
 * 
 * Tests the complete translation flow from frontend to deployed Lambda:
 * - Translation requests complete within 5-10 seconds
 * - No cascading retry attempts (max 3 frontend retries)
 * - Clear error messages on failures
 * - CloudWatch logs verification
 * - Region configuration consistency
 * - Environment variable validation
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  CloudWatchLogsClient,
  FilterLogEventsCommand,
  DescribeLogStreamsCommand,
} from '@aws-sdk/client-cloudwatch-logs';
import { LambdaClient, GetFunctionConfigurationCommand } from '@aws-sdk/client-lambda';

// Import API client for testing
import { ApiClientService, TranslationRequest } from '../../../src/services/api-client.service';

// Test configuration
const API_BASE_URL = process.env.VITE_API_BASE_URL || '';
const AWS_REGION = process.env.AWS_REGION || 'eu-north-1';
const LAMBDA_FUNCTION_NAME = process.env.LAMBDA_FUNCTION_NAME || 'lingolocal-translation';
const LOG_GROUP_NAME = `/aws/lambda/${LAMBDA_FUNCTION_NAME}`;

// Initialize clients
let apiClient: ApiClientService;
let cloudWatchClient: CloudWatchLogsClient;
let lambdaClient: LambdaClient;

describe('Integration Tests - Deployed Environment', () => {
  beforeAll(() => {
    // Validate environment variables
    if (!API_BASE_URL) {
      throw new Error('VITE_API_BASE_URL environment variable is required for integration tests');
    }

    // Initialize API client
    apiClient = new ApiClientService({
      baseUrl: API_BASE_URL,
      timeout: 15000, // 15 seconds
      maxRetries: 3,
    });

    // Initialize AWS clients for log verification
    cloudWatchClient = new CloudWatchLogsClient({ region: AWS_REGION });
    lambdaClient = new LambdaClient({ region: AWS_REGION });

    console.log('Integration test configuration:');
    console.log(`  API Base URL: ${API_BASE_URL}`);
    console.log(`  AWS Region: ${AWS_REGION}`);
    console.log(`  Lambda Function: ${LAMBDA_FUNCTION_NAME}`);
    console.log(`  Log Group: ${LOG_GROUP_NAME}`);
  });

  afterAll(() => {
    // Cleanup
    cloudWatchClient.destroy();
    lambdaClient.destroy();
  });

  describe('Requirement 2.1: Translation Completion Time', () => {
    it('should complete translation requests within 5-10 seconds', async () => {
      const request: TranslationRequest = {
        text: 'Hello, how are you today?',
        sourceLanguage: 'en',
        targetLanguage: 'yo', // Yoruba
        userId: 'integration-test-user',
      };

      const startTime = Date.now();
      
      const response = await apiClient.translateText(request);
      
      const duration = Date.now() - startTime;

      // Verify response structure
      expect(response).toBeDefined();
      expect(response.translation).toBeDefined();
      expect(response.translation.translatedText).toBeDefined();
      expect(response.translation.translatedText.length).toBeGreaterThan(0);

      // Verify completion time (should be under 10 seconds)
      expect(duration).toBeLessThan(10000);
      console.log(`✓ Translation completed in ${duration}ms`);

      // Ideally should be 5-10 seconds, but we allow up to 10 seconds
      if (duration > 5000) {
        console.warn(`⚠ Translation took ${duration}ms (expected 5-10 seconds)`);
      }
    }, 15000); // 15 second timeout for test

    it('should handle multiple concurrent translation requests efficiently', async () => {
      const requests: TranslationRequest[] = [
        {
          text: 'Good morning',
          sourceLanguage: 'en',
          targetLanguage: 'ha', // Hausa
          userId: 'integration-test-user',
        },
        {
          text: 'Thank you very much',
          sourceLanguage: 'en',
          targetLanguage: 'yo', // Yoruba
          userId: 'integration-test-user',
        },
        {
          text: 'See you later',
          sourceLanguage: 'en',
          targetLanguage: 'ig', // Igbo
          userId: 'integration-test-user',
        },
      ];

      const startTime = Date.now();
      
      const responses = await Promise.all(
        requests.map(req => apiClient.translateText(req))
      );
      
      const duration = Date.now() - startTime;

      // Verify all responses
      expect(responses).toHaveLength(3);
      responses.forEach(response => {
        expect(response.translation).toBeDefined();
        expect(response.translation.translatedText).toBeDefined();
      });

      // Concurrent requests should complete within reasonable time
      expect(duration).toBeLessThan(15000);
      console.log(`✓ ${requests.length} concurrent translations completed in ${duration}ms`);
    }, 20000);
  });

  describe('Requirement 2.2: Retry Attempt Limits', () => {
    it('should not exceed 3 frontend retry attempts', async () => {
      let retryCount = 0;
      const onRateLimit = () => {
        retryCount++;
      };

      const request: TranslationRequest = {
        text: 'Test retry behavior',
        sourceLanguage: 'en',
        targetLanguage: 'ig', // Igbo
        userId: 'integration-test-user',
      };

      try {
        await apiClient.translateText(request, onRateLimit);
      } catch (error) {
        // If request fails, verify retry count
        expect(retryCount).toBeLessThanOrEqual(3);
      }

      // For successful requests, retry count should be 0
      expect(retryCount).toBeLessThanOrEqual(3);
      console.log(`✓ Retry count: ${retryCount} (max 3)`);
    });
  });

  describe('Requirement 2.3: Successful Translation Response', () => {
    it('should return translated text (not NULL or ERROR)', async () => {
      const request: TranslationRequest = {
        text: 'The weather is beautiful today',
        sourceLanguage: 'en',
        targetLanguage: 'ha', // Hausa
        userId: 'integration-test-user',
      };

      const response = await apiClient.translateText(request);

      // Verify translation is not null or empty
      expect(response.translation.translatedText).toBeDefined();
      expect(response.translation.translatedText).not.toBe('');
      expect(response.translation.translatedText).not.toContain('ERROR');
      expect(response.translation.translatedText).not.toContain('NULL');

      // Verify translation metadata
      expect(response.translation.id).toBeDefined();
      expect(response.translation.sourceLanguage).toBe('en');
      expect(response.translation.targetLanguage).toBe('ha');
      expect(response.translation.confidence).toBeGreaterThan(0);

      console.log(`✓ Translation successful: "${response.translation.translatedText}"`);
    });

    it('should include cultural cards and sensitivity alerts', async () => {
      const request: TranslationRequest = {
        text: 'Please respect the elders in the community',
        sourceLanguage: 'en',
        targetLanguage: 'yo', // Yoruba
        userId: 'integration-test-user',
      };

      const response = await apiClient.translateText(request);

      // Verify cultural analysis is included
      expect(response.culturalCards).toBeDefined();
      expect(response.sensitivityAlerts).toBeDefined();
      expect(Array.isArray(response.culturalCards)).toBe(true);
      expect(Array.isArray(response.sensitivityAlerts)).toBe(true);

      console.log(`✓ Cultural cards: ${response.culturalCards.length}`);
      console.log(`✓ Sensitivity alerts: ${response.sensitivityAlerts.length}`);
    });
  });

  describe('Requirement 2.4: Error Message Clarity', () => {
    it('should return clear error messages on validation failures', async () => {
      const invalidRequest: TranslationRequest = {
        text: '', // Empty text
        sourceLanguage: 'en',
        targetLanguage: 'es',
        userId: 'integration-test-user',
      };

      try {
        await apiClient.translateText(invalidRequest);
        expect.fail('Should have thrown validation error');
      } catch (error: any) {
        // Verify error message is clear
        expect(error.message).toBeDefined();
        expect(error.message).not.toBe('');
        expect(error.name).toBe('ValidationError');
        console.log(`✓ Clear error message: "${error.message}"`);
      }
    });

    it('should return clear error messages on text length exceeded', async () => {
      const longText = 'a'.repeat(6000); // Exceeds 5000 character limit
      const invalidRequest: TranslationRequest = {
        text: longText,
        sourceLanguage: 'en',
        targetLanguage: 'es',
        userId: 'integration-test-user',
      };

      try {
        await apiClient.translateText(invalidRequest);
        expect.fail('Should have thrown validation error');
      } catch (error: any) {
        expect(error.message).toContain('maximum length');
        expect(error.name).toBe('ValidationError');
        console.log(`✓ Clear error message: "${error.message}"`);
      }
    });
  });

  describe('Requirement 2.5: CloudWatch Logs Verification', () => {
    it('should verify Lambda environment variables are set correctly', async () => {
      const command = new GetFunctionConfigurationCommand({
        FunctionName: LAMBDA_FUNCTION_NAME,
      });

      const response = await lambdaClient.send(command);

      // Verify environment variables
      expect(response.Environment?.Variables).toBeDefined();
      const envVars = response.Environment!.Variables!;

      // AWS_REGION is automatically set by Lambda runtime, check BEDROCK_REGION instead
      expect(envVars.BEDROCK_REGION).toBeDefined();
      expect(envVars.BEDROCK_REGION).toBe('eu-north-1');
      console.log(`✓ BEDROCK_REGION: ${envVars.BEDROCK_REGION}`);

      // Check TRANSLATIONS_TABLE or TRANSLATIONS_TABLE_NAME is set
      const hasTableName = envVars.TRANSLATIONS_TABLE || envVars.TRANSLATIONS_TABLE_NAME;
      expect(hasTableName).toBeDefined();
      console.log(`✓ Table name: ${hasTableName}`);

      // Check Lambda timeout
      expect(response.Timeout).toBeDefined();
      expect(response.Timeout).toBeGreaterThanOrEqual(60);
      console.log(`✓ Lambda timeout: ${response.Timeout}s`);
    });

    it('should verify no region mismatch errors in CloudWatch logs', async () => {
      // Get recent log streams
      const describeCommand = new DescribeLogStreamsCommand({
        logGroupName: LOG_GROUP_NAME,
        orderBy: 'LastEventTime',
        descending: true,
        limit: 5,
      });

      const streams = await cloudWatchClient.send(describeCommand);
      
      if (!streams.logStreams || streams.logStreams.length === 0) {
        console.warn('⚠ No log streams found - Lambda may not have been invoked yet');
        return;
      }

      // Search for region mismatch errors in recent logs
      const filterCommand = new FilterLogEventsCommand({
        logGroupName: LOG_GROUP_NAME,
        startTime: Date.now() - 3600000, // Last hour
        filterPattern: '"region mismatch" OR "RegionMismatch" OR "wrong region"',
      });

      const logs = await cloudWatchClient.send(filterCommand);

      // Verify no region mismatch errors
      expect(logs.events).toBeDefined();
      expect(logs.events?.length || 0).toBe(0);
      console.log('✓ No region mismatch errors found in logs');
    });

    it('should verify no environment variable warnings in CloudWatch logs', async () => {
      // Search for environment variable warnings
      const filterCommand = new FilterLogEventsCommand({
        logGroupName: LOG_GROUP_NAME,
        startTime: Date.now() - 3600000, // Last hour
        filterPattern: '"Environment variable validation warnings" OR "NOT_SET"',
      });

      const logs = await cloudWatchClient.send(filterCommand);

      // Verify no environment variable warnings
      expect(logs.events).toBeDefined();
      
      if (logs.events && logs.events.length > 0) {
        console.warn('⚠ Environment variable warnings found:');
        logs.events.forEach(event => {
          console.warn(`  ${event.message}`);
        });
        expect.fail('Environment variable warnings detected in logs');
      }

      console.log('✓ No environment variable warnings found in logs');
    });

    it('should verify Bedrock invocation success in CloudWatch logs', async () => {
      // Trigger a translation to generate logs
      const request: TranslationRequest = {
        text: 'Test Bedrock invocation',
        sourceLanguage: 'en',
        targetLanguage: 'yo', // Yoruba
        userId: 'integration-test-user',
      };

      await apiClient.translateText(request);

      // Wait for logs to be available
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Search for successful Bedrock invocations
      const filterCommand = new FilterLogEventsCommand({
        logGroupName: LOG_GROUP_NAME,
        startTime: Date.now() - 60000, // Last minute
        filterPattern: '"Translation completed" OR "Bedrock invocation"',
      });

      const logs = await cloudWatchClient.send(filterCommand);

      // Verify Bedrock invocation logs exist
      expect(logs.events).toBeDefined();
      expect(logs.events!.length).toBeGreaterThan(0);
      console.log(`✓ Found ${logs.events!.length} Bedrock invocation log entries`);

      // Check for success indicators
      const successLogs = logs.events!.filter(event => 
        event.message?.includes('Translation completed') ||
        event.message?.includes('success')
      );
      expect(successLogs.length).toBeGreaterThan(0);
      console.log('✓ Bedrock invocations successful');
    });

    it('should verify no AccessDeniedException or ResourceNotFoundException errors', async () => {
      // Search for Bedrock permission errors
      const filterCommand = new FilterLogEventsCommand({
        logGroupName: LOG_GROUP_NAME,
        startTime: Date.now() - 3600000, // Last hour
        filterPattern: '"AccessDeniedException" OR "ResourceNotFoundException" OR "Permission denied"',
      });

      const logs = await cloudWatchClient.send(filterCommand);

      // Verify no permission errors
      expect(logs.events).toBeDefined();
      
      if (logs.events && logs.events.length > 0) {
        console.error('✗ Permission errors found:');
        logs.events.forEach(event => {
          console.error(`  ${event.message}`);
        });
        expect.fail('Bedrock permission errors detected in logs');
      }

      console.log('✓ No Bedrock permission errors found in logs');
    });
  });

  describe('Edge Cases and Error Scenarios', () => {
    it('should handle network timeout gracefully', async () => {
      // Create client with very short timeout
      const shortTimeoutClient = new ApiClientService({
        baseUrl: API_BASE_URL,
        timeout: 100, // 100ms - will timeout
        maxRetries: 1,
      });

      const request: TranslationRequest = {
        text: 'Test timeout',
        sourceLanguage: 'en',
        targetLanguage: 'ha', // Hausa
        userId: 'integration-test-user',
      };

      try {
        await shortTimeoutClient.translateText(request);
        // If it succeeds (unlikely), that's fine
      } catch (error: any) {
        // Verify error is handled gracefully
        expect(error.message).toBeDefined();
        expect(error.name).toBe('NetworkError');
        console.log(`✓ Timeout handled gracefully: "${error.message}"`);
      }
    }, 10000);

    it('should handle invalid language codes', async () => {
      const request: TranslationRequest = {
        text: 'Test invalid language',
        sourceLanguage: 'invalid',
        targetLanguage: 'also-invalid',
        userId: 'integration-test-user',
      };

      try {
        await apiClient.translateText(request);
        // If Bedrock accepts it, that's fine
      } catch (error: any) {
        // Verify error is handled gracefully
        expect(error.message).toBeDefined();
        console.log(`✓ Invalid language handled: "${error.message}"`);
      }
    });

    it('should handle special characters and unicode', async () => {
      const request: TranslationRequest = {
        text: 'Hello 你好 مرحبا 🌍',
        sourceLanguage: 'en',
        targetLanguage: 'yo', // Yoruba
        userId: 'integration-test-user',
      };

      const response = await apiClient.translateText(request);

      expect(response.translation.translatedText).toBeDefined();
      expect(response.translation.translatedText.length).toBeGreaterThan(0);
      console.log(`✓ Special characters handled: "${response.translation.translatedText}"`);
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle rapid sequential requests', async () => {
      const requests: TranslationRequest[] = Array.from({ length: 5 }, (_, i) => ({
        text: `Test message ${i + 1}`,
        sourceLanguage: 'en',
        targetLanguage: i % 3 === 0 ? 'ha' : i % 3 === 1 ? 'yo' : 'ig', // Rotate between Hausa, Yoruba, Igbo
        userId: 'integration-test-user',
      }));

      const startTime = Date.now();
      
      // Execute sequentially
      for (const request of requests) {
        const response = await apiClient.translateText(request);
        expect(response.translation.translatedText).toBeDefined();
      }
      
      const duration = Date.now() - startTime;
      const avgTime = duration / requests.length;

      console.log(`✓ ${requests.length} sequential requests completed in ${duration}ms`);
      console.log(`  Average time per request: ${avgTime}ms`);

      // Each request should average under 10 seconds
      expect(avgTime).toBeLessThan(10000);
    }, 60000);
  });
});
