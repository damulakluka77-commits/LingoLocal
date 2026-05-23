/**
 * useOfflineStatus Hook
 * Monitors network connectivity and manages offline queue synchronization
 */

import { useState, useEffect, useCallback } from 'react';
import { offlineQueueService } from '../services/offline-queue.service';

export interface UseOfflineStatusResult {
  isOnline: boolean;
  queuedRequestsCount: number;
  syncQueue: () => Promise<void>;
  isSyncing: boolean;
}

export const useOfflineStatus = (): UseOfflineStatusResult => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [queuedRequestsCount, setQueuedRequestsCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  /**
   * Update queued requests count
   */
  const updateQueuedCount = useCallback(async () => {
    try {
      const count = await offlineQueueService.getQueuedCount();
      setQueuedRequestsCount(count);
    } catch (error) {
      console.error('Failed to get queued requests count:', error);
    }
  }, []);

  /**
   * Sync queued requests with the backend
   */
  const syncQueue = useCallback(async () => {
    if (!navigator.onLine || isSyncing) {
      return;
    }

    setIsSyncing(true);

    try {
      await offlineQueueService.processQueue();
      await updateQueuedCount();
    } catch (error) {
      console.error('Failed to sync queue:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, updateQueuedCount]);

  /**
   * Handle online event
   */
  const handleOnline = useCallback(async () => {
    setIsOnline(true);
    
    // Automatically sync queue when coming back online
    await syncQueue();
  }, [syncQueue]);

  /**
   * Handle offline event
   */
  const handleOffline = useCallback(() => {
    setIsOnline(false);
  }, []);

  /**
   * Set up event listeners for online/offline events
   */
  useEffect(() => {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial queue count update
    updateQueuedCount();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleOnline, handleOffline, updateQueuedCount]);

  /**
   * Periodically update queue count
   */
  useEffect(() => {
    const interval = setInterval(() => {
      updateQueuedCount();
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, [updateQueuedCount]);

  return {
    isOnline,
    queuedRequestsCount,
    syncQueue,
    isSyncing,
  };
};
