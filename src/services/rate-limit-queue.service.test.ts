/**
 * Rate Limit Queue Service Tests
 * Tests rate limit handling, queuing, and retry logic
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { rateLimitQueueService } from './rate-limit-queue.service';
import { apiClient, RateLimitError } from './api-client.service';
import { offlineCacheService } from './offline-cache.service';

// Mock dependencies
vi.mock('./api-client.service', () => ({
  apiClient: {
    translateText: vi.fn(),
  },
  RateLimitError: class RateLimitError extends Error {
    statusCode = 429;
    code = 'RATE_LIMIT_ERROR';
    retryable = true;
    constructor(message: string) {
      super(message);
      this.name = 'RateLimitError';
    }
  },
}));

vi.mock('./offline-cache.service', () => ({
  offlineCacheService: {
    enqueueRequest: vi.fn(),
    addTranslation: vi.fn(),
  },
}));

describe('RateLimitQueueService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rateLimitQueueService.clearQueue();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('enqueueRateLimitedRequest', () => {
    it('should enqueue a rate-limited request', async () => {
      const request = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      const id = await rateLimitQueueService.enqueueRateLimitedRequest(request);

      expect(id).toBeDefined();
      expect(rateLimitQueueService.getQueuedCount()).toBe(1);
      expect(offlineCacheService.enqueueRequest).toHaveBeenCalledWith({
        type: 'rate-limited-translation',
        data: request,
      });
    });

    it('should schedule processing after enqueueing', async () => {
      const request = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      await rateLimitQueueService.enqueueRateLimitedRequest(request);

      expect(rateLimitQueueService.getNextRetryTime()).toBeGreaterThan(0);
    });
  });

  describe('processQueue', () => {
    it('should process queued requests successfully', async () => {
      const request = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      const mockResponse = {
        translation: {
          id: '123',
          originalText: 'Hello',
          translatedText: 'Hola',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          timestamp: Date.now(),
          confidence: 0.95,
        },
        culturalCards: [],
        sensitivityAlerts: [],
      };

      vi.mocked(apiClient.translateText).mockResolvedValue(mockResponse);

      await rateLimitQueueService.enqueueRateLimitedRequest(request);
      
      // Fast-forward time to trigger processing
      await vi.advanceTimersByTimeAsync(2000);

      expect(apiClient.translateText).toHaveBeenCalledWith(request);
      expect(offlineCacheService.addTranslation).toHaveBeenCalledWith(mockResponse.translation);
      expect(rateLimitQueueService.getQueuedCount()).toBe(0);
    });

    it('should retry with exponential backoff on rate limit error', async () => {
      const request = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      vi.mocked(apiClient.translateText).mockRejectedValue(
        new RateLimitError('Rate limit exceeded')
      );

      await rateLimitQueueService.enqueueRateLimitedRequest(request);
      
      // First attempt
      await vi.advanceTimersByTimeAsync(2000);
      expect(apiClient.translateText).toHaveBeenCalledTimes(1);
      expect(rateLimitQueueService.getQueuedCount()).toBe(1);

      // Second attempt (4 seconds delay)
      await vi.advanceTimersByTimeAsync(4000);
      expect(apiClient.translateText).toHaveBeenCalledTimes(2);
      expect(rateLimitQueueService.getQueuedCount()).toBe(1);
    });

    it('should remove request after max retry attempts', async () => {
      const request = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      vi.mocked(apiClient.translateText).mockRejectedValue(
        new RateLimitError('Rate limit exceeded')
      );

      await rateLimitQueueService.enqueueRateLimitedRequest(request);
      
      // Process through all retry attempts
      for (let i = 0; i < 5; i++) {
        const delay = 2000 * Math.pow(2, i);
        await vi.advanceTimersByTimeAsync(delay);
      }

      expect(rateLimitQueueService.getQueuedCount()).toBe(0);
    });

    it('should not process queue if already processing', async () => {
      const request = {
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      vi.mocked(apiClient.translateText).mockImplementation(
        () => new Promise(resolve => setTimeout(resolve, 5000))
      );

      await rateLimitQueueService.enqueueRateLimitedRequest(request);
      
      // Advance time so the request is ready to be processed
      await vi.advanceTimersByTimeAsync(2000);
      
      // Start processing concurrently
      const promise1 = rateLimitQueueService.processQueue();
      const promise2 = rateLimitQueueService.processQueue();

      await Promise.all([promise1, promise2]);

      // Should only call once (second call should be blocked by isProcessing flag)
      expect(apiClient.translateText).toHaveBeenCalledTimes(1);
    });
  });

  describe('getQueuedCount', () => {
    it('should return correct count of queued requests', async () => {
      expect(rateLimitQueueService.getQueuedCount()).toBe(0);

      await rateLimitQueueService.enqueueRateLimitedRequest({
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      });

      expect(rateLimitQueueService.getQueuedCount()).toBe(1);

      await rateLimitQueueService.enqueueRateLimitedRequest({
        text: 'World',
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      });

      expect(rateLimitQueueService.getQueuedCount()).toBe(2);
    });
  });

  describe('clearQueue', () => {
    it('should clear all queued requests', async () => {
      await rateLimitQueueService.enqueueRateLimitedRequest({
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      });

      await rateLimitQueueService.enqueueRateLimitedRequest({
        text: 'World',
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      });

      expect(rateLimitQueueService.getQueuedCount()).toBe(2);

      rateLimitQueueService.clearQueue();

      expect(rateLimitQueueService.getQueuedCount()).toBe(0);
    });
  });

  describe('getNextRetryTime', () => {
    it('should return null when queue is empty', () => {
      expect(rateLimitQueueService.getNextRetryTime()).toBeNull();
    });

    it('should return estimated time until next retry', async () => {
      await rateLimitQueueService.enqueueRateLimitedRequest({
        text: 'Hello',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      });

      const nextRetryTime = rateLimitQueueService.getNextRetryTime();
      expect(nextRetryTime).toBeGreaterThan(0);
      expect(nextRetryTime).toBeLessThanOrEqual(2000);
    });
  });
});
