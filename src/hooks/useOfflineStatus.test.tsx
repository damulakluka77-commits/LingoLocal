/**
 * Tests for useOfflineStatus hook
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useOfflineStatus } from './useOfflineStatus';
import { offlineQueueService } from '../services/offline-queue.service';

// Mock the offline queue service
vi.mock('../services/offline-queue.service', () => ({
  offlineQueueService: {
    getQueuedCount: vi.fn(),
    processQueue: vi.fn(),
  },
}));

describe('useOfflineStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize with online status', () => {
    vi.mocked(offlineQueueService.getQueuedCount).mockResolvedValue(0);

    const { result } = renderHook(() => useOfflineStatus());

    expect(result.current.isOnline).toBe(true);
    expect(result.current.isSyncing).toBe(false);
  });

  it('should update queued requests count on mount', async () => {
    vi.mocked(offlineQueueService.getQueuedCount).mockResolvedValue(5);

    const { result } = renderHook(() => useOfflineStatus());

    await waitFor(() => {
      expect(result.current.queuedRequestsCount).toBe(5);
    });
  });

  it('should handle offline event', async () => {
    vi.mocked(offlineQueueService.getQueuedCount).mockResolvedValue(0);

    const { result } = renderHook(() => useOfflineStatus());

    // Simulate going offline
    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false,
      });
      window.dispatchEvent(new Event('offline'));
    });

    await waitFor(() => {
      expect(result.current.isOnline).toBe(false);
    });
  });

  it('should handle online event and sync queue', async () => {
    vi.mocked(offlineQueueService.getQueuedCount).mockResolvedValue(3);
    vi.mocked(offlineQueueService.processQueue).mockResolvedValue();

    // Start offline
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false,
    });

    const { result } = renderHook(() => useOfflineStatus());

    // Verify we're offline
    expect(result.current.isOnline).toBe(false);

    // Simulate going online
    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: true,
      });
      window.dispatchEvent(new Event('online'));
    });

    // Wait for the online handler to complete
    await waitFor(() => {
      expect(result.current.isOnline).toBe(true);
    }, { timeout: 2000 });

    await waitFor(() => {
      expect(offlineQueueService.processQueue).toHaveBeenCalled();
    }, { timeout: 2000 });
  });

  it('should manually sync queue when online', async () => {
    vi.mocked(offlineQueueService.getQueuedCount).mockResolvedValue(2);
    vi.mocked(offlineQueueService.processQueue).mockResolvedValue();

    const { result } = renderHook(() => useOfflineStatus());

    await act(async () => {
      await result.current.syncQueue();
    });

    expect(offlineQueueService.processQueue).toHaveBeenCalled();
  });

  it('should not sync queue when offline', async () => {
    vi.mocked(offlineQueueService.getQueuedCount).mockResolvedValue(0);
    vi.mocked(offlineQueueService.processQueue).mockResolvedValue();

    // Start offline
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false,
    });

    const { result } = renderHook(() => useOfflineStatus());

    await act(async () => {
      await result.current.syncQueue();
    });

    expect(offlineQueueService.processQueue).not.toHaveBeenCalled();
  });

  it('should prevent concurrent sync operations', async () => {
    let callCount = 0;
    let resolveFirstCall: (() => void) | null = null;
    
    vi.mocked(offlineQueueService.getQueuedCount).mockResolvedValue(0);
    vi.mocked(offlineQueueService.processQueue).mockImplementation(
      () => {
        callCount++;
        // First call waits for manual resolution
        if (callCount === 1) {
          return new Promise(resolve => {
            resolveFirstCall = resolve as () => void;
          });
        }
        // Subsequent calls resolve immediately
        return Promise.resolve();
      }
    );

    const { result } = renderHook(() => useOfflineStatus());

    // Wait for initial mount
    await waitFor(() => {
      expect(result.current.queuedRequestsCount).toBe(0);
    });

    // Start first sync (will hang until we resolve it)
    let firstSyncComplete = false;
    act(() => {
      result.current.syncQueue().then(() => {
        firstSyncComplete = true;
      });
    });

    // Wait a bit to ensure first sync has started
    await new Promise(resolve => setTimeout(resolve, 10));

    // Verify first sync is in progress
    expect(result.current.isSyncing).toBe(true);
    expect(callCount).toBe(1);

    // Try to start second sync while first is in progress
    await act(async () => {
      await result.current.syncQueue();
    });

    // Second call should have been blocked
    expect(callCount).toBe(1);
    expect(result.current.isSyncing).toBe(true);

    // Now resolve the first call
    expect(resolveFirstCall).not.toBeNull();
    await act(async () => {
      resolveFirstCall!();
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    // Wait for first sync to complete
    await waitFor(() => {
      expect(firstSyncComplete).toBe(true);
      expect(result.current.isSyncing).toBe(false);
    });
  });
});
