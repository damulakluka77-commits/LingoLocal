/**
 * Unit tests for useDeleteTranslation hook
 * 
 * Tests deletion functionality including:
 * - Successful deletion from both DynamoDB and cache
 * - Optimistic updates
 * - Error handling and rollback
 * - Cache invalidation
 * 
 * Requirements: 8.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDeleteTranslation } from './useDeleteTranslation';
import { apiClient } from '../services/api-client.service';
import { offlineCacheService } from '../services/offline-cache.service';

// Mock the services
vi.mock('../services/api-client.service', () => ({
  apiClient: {
    deleteTranslation: vi.fn(),
  },
}));

vi.mock('../services/offline-cache.service', () => ({
  offlineCacheService: {
    deleteTranslation: vi.fn(),
  },
}));

describe('useDeleteTranslation', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it('should delete translation from both API and cache', async () => {
    const mockDeleteApi = vi.mocked(apiClient.deleteTranslation);
    const mockDeleteCache = vi.mocked(offlineCacheService.deleteTranslation);

    mockDeleteApi.mockResolvedValue(undefined);
    mockDeleteCache.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteTranslation(), { wrapper });

    await result.current.deleteTranslation('test-id-123');

    await waitFor(() => {
      expect(mockDeleteApi).toHaveBeenCalledWith('test-id-123');
      expect(mockDeleteCache).toHaveBeenCalledWith('test-id-123');
    });
  });

  it('should handle deletion errors', async () => {
    const mockDeleteApi = vi.mocked(apiClient.deleteTranslation);
    const mockDeleteCache = vi.mocked(offlineCacheService.deleteTranslation);

    const error = new Error('Deletion failed');
    mockDeleteApi.mockRejectedValue(error);
    mockDeleteCache.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteTranslation(), { wrapper });

    await expect(result.current.deleteTranslation('test-id-123')).rejects.toThrow('Deletion failed');

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
      expect(result.current.error).toEqual(error);
    });
  });

  it('should set isDeleting state during deletion', async () => {
    const mockDeleteApi = vi.mocked(apiClient.deleteTranslation);
    const mockDeleteCache = vi.mocked(offlineCacheService.deleteTranslation);

    mockDeleteApi.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    mockDeleteCache.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteTranslation(), { wrapper });

    expect(result.current.isDeleting).toBe(false);

    const deletePromise = result.current.deleteTranslation('test-id-123');

    await waitFor(() => {
      expect(result.current.isDeleting).toBe(true);
    });

    await deletePromise;

    await waitFor(() => {
      expect(result.current.isDeleting).toBe(false);
    });
  });

  it('should invalidate history queries after successful deletion', async () => {
    const mockDeleteApi = vi.mocked(apiClient.deleteTranslation);
    const mockDeleteCache = vi.mocked(offlineCacheService.deleteTranslation);

    mockDeleteApi.mockResolvedValue(undefined);
    mockDeleteCache.mockResolvedValue(undefined);

    // Set up some cached history data
    queryClient.setQueryData(['translationHistory'], {
      translations: [
        { id: 'test-id-123', originalText: 'Hello', translatedText: 'Hola' },
        { id: 'test-id-456', originalText: 'Goodbye', translatedText: 'Adiós' },
      ],
      count: 2,
    });

    const { result } = renderHook(() => useDeleteTranslation(), { wrapper });

    await result.current.deleteTranslation('test-id-123');

    await waitFor(() => {
      // The query should be invalidated
      const state = queryClient.getQueryState(['translationHistory']);
      expect(state?.isInvalidated).toBe(true);
    });
  });

  it('should optimistically remove translation from cache', async () => {
    const mockDeleteApi = vi.mocked(apiClient.deleteTranslation);
    const mockDeleteCache = vi.mocked(offlineCacheService.deleteTranslation);

    mockDeleteApi.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    mockDeleteCache.mockResolvedValue(undefined);

    // Set up cached history data
    queryClient.setQueryData(['translationHistory'], {
      translations: [
        { id: 'test-id-123', originalText: 'Hello', translatedText: 'Hola', timestamp: 1000 },
        { id: 'test-id-456', originalText: 'Goodbye', translatedText: 'Adiós', timestamp: 2000 },
      ],
      count: 2,
    });

    const { result } = renderHook(() => useDeleteTranslation(), { wrapper });

    const deletePromise = result.current.deleteTranslation('test-id-123');

    // Check that the translation is optimistically removed
    await waitFor(() => {
      const data = queryClient.getQueryData<{ translations: any[]; count: number }>(['translationHistory']);
      expect(data?.translations).toHaveLength(1);
      expect(data?.translations[0].id).toBe('test-id-456');
      expect(data?.count).toBe(1);
    });

    await deletePromise;
  });
});
