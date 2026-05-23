/**
 * Rate Limit Queue Service
 * Handles queuing and retry of rate-limited requests
 * Requirement 11.3: Rate limit handling with exponential backoff
 */

import { offlineCacheService } from './offline-cache.service';
import { apiClient, RateLimitError } from './api-client.service';
import type { TranslationRequest, TranslationResponse } from './api-client.service';

export interface RateLimitedRequest {
  id: string;
  request: TranslationRequest;
  timestamp: number;
  retryCount: number;
  nextRetryAt: number;
}

const MAX_RETRY_ATTEMPTS = 5;
const BASE_RETRY_DELAY = 2000; // 2 seconds

class RateLimitQueueService {
  private isProcessing = false;
  private processingTimer: ReturnType<typeof setTimeout> | null = null;
  private rateLimitedRequests: Map<string, RateLimitedRequest> = new Map();

  /**
   * Enqueue a rate-limited request
   * Returns the request ID
   */
  async enqueueRateLimitedRequest(request: TranslationRequest): Promise<string> {
    const id = crypto.randomUUID();
    const now = Date.now();
    
    const rateLimitedRequest: RateLimitedRequest = {
      id,
      request,
      timestamp: now,
      retryCount: 0,
      nextRetryAt: now + BASE_RETRY_DELAY,
    };

    this.rateLimitedRequests.set(id, rateLimitedRequest);

    // Store in offline cache as well for persistence
    await offlineCacheService.enqueueRequest({
      type: 'rate-limited-translation',
      data: request,
    });

    // Schedule processing
    this.scheduleProcessing();

    return id;
  }

  /**
   * Schedule processing of rate-limited requests
   */
  private scheduleProcessing(): void {
    if (this.processingTimer) {
      return;
    }

    // Find the next request to process
    const nextRequest = this.getNextRequestToProcess();
    if (!nextRequest) {
      return;
    }

    const delay = Math.max(0, nextRequest.nextRetryAt - Date.now());

    this.processingTimer = setTimeout(() => {
      this.processingTimer = null;
      this.processQueue();
    }, delay);
  }

  /**
   * Get the next request that should be processed
   */
  private getNextRequestToProcess(): RateLimitedRequest | null {
    const now = Date.now();
    let nextRequest: RateLimitedRequest | null = null;

    for (const request of this.rateLimitedRequests.values()) {
      if (request.nextRetryAt <= now) {
        return request;
      }
      if (!nextRequest || request.nextRetryAt < nextRequest.nextRetryAt) {
        nextRequest = request;
      }
    }

    return nextRequest;
  }

  /**
   * Process all queued rate-limited requests
   */
  async processQueue(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      const now = Date.now();
      const requestsToProcess = Array.from(this.rateLimitedRequests.values())
        .filter(req => req.nextRetryAt <= now)
        .sort((a, b) => a.nextRetryAt - b.nextRetryAt);

      for (const rateLimitedRequest of requestsToProcess) {
        try {
          await this.processRequest(rateLimitedRequest);
          
          // Success - remove from queue
          this.rateLimitedRequests.delete(rateLimitedRequest.id);
        } catch (error) {
          if (error instanceof RateLimitError) {
            // Still rate limited - update retry time with exponential backoff
            rateLimitedRequest.retryCount++;
            
            if (rateLimitedRequest.retryCount >= MAX_RETRY_ATTEMPTS) {
              console.warn(
                `Removing rate-limited request ${rateLimitedRequest.id} after ${MAX_RETRY_ATTEMPTS} attempts`
              );
              this.rateLimitedRequests.delete(rateLimitedRequest.id);
            } else {
              // Calculate exponential backoff delay
              const delay = BASE_RETRY_DELAY * Math.pow(2, rateLimitedRequest.retryCount);
              rateLimitedRequest.nextRetryAt = Date.now() + delay;
              
              console.log(
                `Rate limit still active. Retry ${rateLimitedRequest.retryCount}/${MAX_RETRY_ATTEMPTS} scheduled in ${delay}ms`
              );
            }
          } else {
            // Other error - remove from rate limit queue
            console.error('Failed to process rate-limited request:', error);
            this.rateLimitedRequests.delete(rateLimitedRequest.id);
          }
        }
      }

      // Schedule next processing if there are more requests
      if (this.rateLimitedRequests.size > 0) {
        this.scheduleProcessing();
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single rate-limited request
   */
  private async processRequest(rateLimitedRequest: RateLimitedRequest): Promise<TranslationResponse> {
    const result = await apiClient.translateText(rateLimitedRequest.request);

    // Store the result in the cache
    if (result.translation) {
      await offlineCacheService.addTranslation(result.translation);
    }

    return result;
  }

  /**
   * Get the count of queued rate-limited requests
   */
  getQueuedCount(): number {
    return this.rateLimitedRequests.size;
  }

  /**
   * Get all queued requests
   */
  getQueuedRequests(): RateLimitedRequest[] {
    return Array.from(this.rateLimitedRequests.values());
  }

  /**
   * Clear all queued requests
   */
  clearQueue(): void {
    if (this.processingTimer) {
      clearTimeout(this.processingTimer);
      this.processingTimer = null;
    }
    this.rateLimitedRequests.clear();
  }

  /**
   * Check if queue is currently being processed
   */
  isQueueProcessing(): boolean {
    return this.isProcessing;
  }

  /**
   * Get estimated time until next retry
   */
  getNextRetryTime(): number | null {
    const nextRequest = this.getNextRequestToProcess();
    if (!nextRequest) {
      return null;
    }
    return Math.max(0, nextRequest.nextRetryAt - Date.now());
  }
}

// Export singleton instance
export const rateLimitQueueService = new RateLimitQueueService();
