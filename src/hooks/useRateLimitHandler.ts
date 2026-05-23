/**
 * Rate Limit Handler Hook
 * Manages rate limit detection, queuing, and user notifications
 * Requirement 11.3: Rate limit handling with user notification
 */

import { useCallback, useEffect, useState } from 'react';
import { rateLimitQueueService } from '@/services/rate-limit-queue.service';
import { RateLimitError } from '@/services/api-client.service';
import { useToast } from './useToast';

export interface UseRateLimitHandlerResult {
  queuedCount: number;
  isProcessing: boolean;
  nextRetryTime: number | null;
  handleRateLimit: (error: RateLimitError, requestData?: any) => Promise<void>;
}

export function useRateLimitHandler(): UseRateLimitHandlerResult {
  const [queuedCount, setQueuedCount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [nextRetryTime, setNextRetryTime] = useState<number | null>(null);
  const { toast } = useToast();

  // Update queue status
  const updateQueueStatus = useCallback(() => {
    setQueuedCount(rateLimitQueueService.getQueuedCount());
    setIsProcessing(rateLimitQueueService.isQueueProcessing());
    setNextRetryTime(rateLimitQueueService.getNextRetryTime());
  }, []);

  // Poll queue status
  useEffect(() => {
    updateQueueStatus();
    
    const interval = setInterval(() => {
      updateQueueStatus();
    }, 1000);

    return () => clearInterval(interval);
  }, [updateQueueStatus]);

  /**
   * Handle rate limit error by queuing the request and notifying the user
   */
  const handleRateLimit = useCallback(
    async (error: RateLimitError, requestData?: any) => {
      if (!requestData) {
        console.warn('Rate limit error without request data, cannot queue');
        return;
      }

      try {
        // Queue the request
        await rateLimitQueueService.enqueueRateLimitedRequest(requestData);
        
        // Update status
        updateQueueStatus();

        // Get estimated retry time
        const retryTime = rateLimitQueueService.getNextRetryTime();
        const retrySeconds = retryTime ? Math.ceil(retryTime / 1000) : 0;

        // Show notification to user
        toast({
          variant: 'warning',
          title: 'Rate Limit Reached',
          description: retrySeconds > 0
            ? `Your request has been queued and will be retried in approximately ${retrySeconds} seconds.`
            : 'Your request has been queued and will be retried shortly.',
        });
      } catch (err) {
        console.error('Failed to queue rate-limited request:', err);
        
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to queue your request. Please try again later.',
        });
      }
    },
    [toast, updateQueueStatus]
  );

  return {
    queuedCount,
    isProcessing,
    nextRetryTime,
    handleRateLimit,
  };
}
