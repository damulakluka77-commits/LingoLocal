/**
 * Offline Queue Manager
 * Manages queuing of requests when offline and synchronization when online
 * Implements retry logic with max 3 attempts
 */

import { offlineCacheService, type QueuedRequest } from './offline-cache.service';
import { apiClient } from './api-client.service';

export interface TranslationRequest {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  userId?: string;
}

export type QueuedRequestType = 'translation' | 'delete' | 'favorite';

export interface QueuedRequestPayload {
  type: QueuedRequestType;
  data: any;
}

const MAX_RETRY_ATTEMPTS = 3;

class OfflineQueueService {
  private isProcessing = false;

  /**
   * Enqueue a request for processing when online
   */
  async enqueue(type: QueuedRequestType, data: any): Promise<string> {
    const payload: QueuedRequestPayload = {
      type,
      data,
    };

    const id = await offlineCacheService.enqueueRequest(payload);
    return id;
  }

  /**
   * Process all queued requests
   * Called when connectivity is restored
   */
  async processQueue(): Promise<void> {
    if (this.isProcessing) {
      console.log('Queue processing already in progress');
      return;
    }

    this.isProcessing = true;

    try {
      const queuedRequests = await offlineCacheService.getQueuedRequests();

      for (const queuedItem of queuedRequests) {
        try {
          await this.processRequest(queuedItem);
          await offlineCacheService.dequeueRequest(queuedItem.id);
        } catch (error) {
          console.error('Failed to process queued request:', error);
          
          // Increment retry count
          await offlineCacheService.incrementRetryCount(queuedItem.id);

          // Remove after max retry attempts
          if (queuedItem.retryCount >= MAX_RETRY_ATTEMPTS - 1) {
            console.warn(`Removing request ${queuedItem.id} after ${MAX_RETRY_ATTEMPTS} failed attempts`);
            await offlineCacheService.dequeueRequest(queuedItem.id);
          }
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single queued request
   */
  private async processRequest(queuedItem: QueuedRequest): Promise<void> {
    const payload = queuedItem.request as QueuedRequestPayload;

    switch (payload.type) {
      case 'translation':
        await this.processTranslationRequest(payload.data);
        break;
      case 'delete':
        await this.processDeleteRequest(payload.data);
        break;
      case 'favorite':
        await this.processFavoriteRequest(payload.data);
        break;
      default:
        console.warn(`Unknown request type: ${payload.type}`);
    }
  }

  /**
   * Process a translation request
   */
  private async processTranslationRequest(data: TranslationRequest): Promise<void> {
    const result = await apiClient.translateText(data);

    // Store the result in the cache
    if (result.translation) {
      await offlineCacheService.addTranslation(result.translation);
    }
  }

  /**
   * Process a delete request
   */
  private async processDeleteRequest(data: { id: string }): Promise<void> {
    await apiClient.deleteTranslation(data.id);
    await offlineCacheService.deleteTranslation(data.id);
  }

  /**
   * Process a favorite request
   */
  private async processFavoriteRequest(data: { id: string; isFavorite: boolean }): Promise<void> {
    // This would call an API endpoint to update favorite status
    // For now, just update the local cache
    const translation = await offlineCacheService.getTranslation(data.id);
    if (translation) {
      translation.isFavorite = data.isFavorite;
      await offlineCacheService.addTranslation(translation);
    }
  }

  /**
   * Get the count of queued requests
   */
  async getQueuedCount(): Promise<number> {
    const requests = await offlineCacheService.getQueuedRequests();
    return requests.length;
  }

  /**
   * Clear all queued requests
   */
  async clearQueue(): Promise<void> {
    const requests = await offlineCacheService.getQueuedRequests();
    for (const request of requests) {
      await offlineCacheService.dequeueRequest(request.id);
    }
  }

  /**
   * Check if queue is currently being processed
   */
  isQueueProcessing(): boolean {
    return this.isProcessing;
  }
}

// Export singleton instance
export const offlineQueueService = new OfflineQueueService();
