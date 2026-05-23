/**
 * Tests for useTranslationHistory Hook
 * 
 * Tests cover:
 * - Basic history retrieval
 * - Search functionality
 * - Language filtering
 * - Pagination support
 * - Error handling
 * - Loading states
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTranslationHistory } from './useTranslationHistory';
import { apiClient, type HistoryResponse, type Translation } from '../services/api-client.service';

// Mock the API client
vi.mock('../services/api-client.service', () => ({
  apiClient: {
    getTranslationHistory: vi.fn(),
  },
}));

// Helper to create a wrapper with QueryClient
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

// Helper to create mock translation
const createMockTranslation = (overrides?: Partial<Translation>): Translation => ({
  id: 'test-id-1',
  originalText: 'Hello',
  translatedText: 'Hola',
  sourceLanguage: 'en',
  targetLanguage: 'es',
  timestamp: Date.now(),
  confidence: 0.95,
  ...overrides,
});

describe('useTranslationHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches translation history successfully', async () => {
    const mockResponse: HistoryResponse = {
      translations: [
        createMockTranslation({ id: '1' }),
        createMockTranslation({ id: '2' }),
      ],
      count: 2,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useTranslationHistory(), {
      wrapper: createWrapper(),
    });

    // Initially loading
    expect(result.current.isLoading).toBe(true);
    expect(result.current.translations).toEqual([]);

    // Wait for data to load
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.translations).toHaveLength(2);
    expect(result.current.count).toBe(2);
    expect(result.current.isError).toBe(false);
    expect(apiClient.getTranslationHistory).toHaveBeenCalledWith({
      limit: 50,
      searchQuery: undefined,
      languageFilter: undefined,
      lastEvaluatedKey: undefined,
    });
  });

  it('applies search query parameter', async () => {
    const mockResponse: HistoryResponse = {
      translations: [createMockTranslation({ originalText: 'Hello world' })],
      count: 1,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () => useTranslationHistory({ searchQuery: 'hello' }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(apiClient.getTranslationHistory).toHaveBeenCalledWith({
      limit: 50,
      searchQuery: 'hello',
      languageFilter: undefined,
      lastEvaluatedKey: undefined,
    });
  });

  it('applies language filter parameters', async () => {
    const mockResponse: HistoryResponse = {
      translations: [
        createMockTranslation({
          sourceLanguage: 'en',
          targetLanguage: 'fr',
        }),
      ],
      count: 1,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () =>
        useTranslationHistory({
          languageFilter: { source: 'en', target: 'fr' },
        }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(apiClient.getTranslationHistory).toHaveBeenCalledWith({
      limit: 50,
      searchQuery: undefined,
      languageFilter: { source: 'en', target: 'fr' },
      lastEvaluatedKey: undefined,
    });
  });

  it('supports pagination with lastEvaluatedKey', async () => {
    const mockResponse: HistoryResponse = {
      translations: [createMockTranslation()],
      lastEvaluatedKey: 'next-page-key',
      count: 1,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () => useTranslationHistory({ lastEvaluatedKey: 'current-page-key' }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.hasNextPage).toBe(true);
    expect(result.current.lastEvaluatedKey).toBe('next-page-key');
    expect(apiClient.getTranslationHistory).toHaveBeenCalledWith({
      limit: 50,
      searchQuery: undefined,
      languageFilter: undefined,
      lastEvaluatedKey: 'current-page-key',
    });
  });

  it('indicates no next page when lastEvaluatedKey is undefined', async () => {
    const mockResponse: HistoryResponse = {
      translations: [createMockTranslation()],
      count: 1,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useTranslationHistory(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.hasNextPage).toBe(false);
    expect(result.current.lastEvaluatedKey).toBeUndefined();
  });

  it('respects custom limit parameter', async () => {
    const mockResponse: HistoryResponse = {
      translations: Array.from({ length: 10 }, (_, i) =>
        createMockTranslation({ id: `${i}` })
      ),
      count: 10,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useTranslationHistory({ limit: 10 }), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(apiClient.getTranslationHistory).toHaveBeenCalledWith({
      limit: 10,
      searchQuery: undefined,
      languageFilter: undefined,
      lastEvaluatedKey: undefined,
    });
  });

  it('handles errors gracefully', async () => {
    const mockError = new Error('Network error');
    vi.mocked(apiClient.getTranslationHistory).mockRejectedValue(mockError);

    const { result } = renderHook(() => useTranslationHistory(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isError).toBe(true);
    expect(result.current.error).toEqual(mockError);
    expect(result.current.translations).toEqual([]);
  });

  it('can be disabled with enabled flag', async () => {
    const { result } = renderHook(
      () => useTranslationHistory({ enabled: false }),
      { wrapper: createWrapper() }
    );

    // Should not be loading or fetching
    expect(result.current.isLoading).toBe(false);
    expect(apiClient.getTranslationHistory).not.toHaveBeenCalled();
  });

  it('combines search and filter parameters', async () => {
    const mockResponse: HistoryResponse = {
      translations: [
        createMockTranslation({
          originalText: 'Hello world',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        }),
      ],
      count: 1,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () =>
        useTranslationHistory({
          searchQuery: 'hello',
          languageFilter: { source: 'en', target: 'es' },
          limit: 25,
        }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(apiClient.getTranslationHistory).toHaveBeenCalledWith({
      limit: 25,
      searchQuery: 'hello',
      languageFilter: { source: 'en', target: 'es' },
      lastEvaluatedKey: undefined,
    });
  });

  it('returns empty array when no translations found', async () => {
    const mockResponse: HistoryResponse = {
      translations: [],
      count: 0,
    };

    vi.mocked(apiClient.getTranslationHistory).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useTranslationHistory(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.translations).toEqual([]);
    expect(result.current.count).toBe(0);
    expect(result.current.hasNextPage).toBe(false);
  });
});
