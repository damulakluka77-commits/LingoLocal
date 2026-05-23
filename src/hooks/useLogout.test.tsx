/**
 * Tests for useLogout hook
 * Validates: Requirements 12.6
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useLogout } from './useLogout';
import { offlineCacheService } from '../services/offline-cache.service';

// Mock the offline cache service
vi.mock('../services/offline-cache.service', () => ({
  offlineCacheService: {
    clearAll: vi.fn(),
  },
}));

// Mock localStorage
const localStorageMock: { [key: string]: string } = {};
const getItemSpy = vi.fn((key: string) => localStorageMock[key] || null);
const setItemSpy = vi.fn((key: string, value: string) => {
  localStorageMock[key] = value;
});
const removeItemSpy = vi.fn((key: string) => {
  delete localStorageMock[key];
});
const clearSpy = vi.fn(() => {
  Object.keys(localStorageMock).forEach(key => delete localStorageMock[key]);
});

Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: getItemSpy,
    setItem: setItemSpy,
    removeItem: removeItemSpy,
    clear: clearSpy,
  },
});

describe('useLogout', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    Object.keys(localStorageMock).forEach(key => delete localStorageMock[key]);

    // Create a fresh query client for each test
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );

  it('should clear IndexedDB cache on logout', async () => {
    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();

    expect(offlineCacheService.clearAll).toHaveBeenCalledTimes(1);
  });

  it('should clear TanStack Query cache on logout', async () => {
    // Add some data to the query cache
    queryClient.setQueryData(['test-key'], { data: 'test-data' });
    
    expect(queryClient.getQueryData(['test-key'])).toEqual({ data: 'test-data' });

    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();

    // Verify query cache is cleared
    expect(queryClient.getQueryData(['test-key'])).toBeUndefined();
  });

  it('should clear localStorage query cache persister data on logout', async () => {
    // Set up localStorage with query cache data
    localStorageMock['lingolocal-query-cache'] = JSON.stringify({ some: 'data' });

    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();

    expect(removeItemSpy).toHaveBeenCalledWith('lingolocal-query-cache');
    expect(localStorageMock['lingolocal-query-cache']).toBeUndefined();
  });

  it('should preserve theme preference on logout', async () => {
    // Set up localStorage with theme preference
    localStorageMock['lingolocal-theme'] = 'dark';

    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();

    // Theme preference should NOT be removed
    expect(removeItemSpy).not.toHaveBeenCalledWith('lingolocal-theme');
    expect(localStorageMock['lingolocal-theme']).toBe('dark');
  });

  it('should clear all data types in correct order', async () => {
    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();

    // Verify all clearing operations were called
    expect(offlineCacheService.clearAll).toHaveBeenCalled();
    expect(removeItemSpy).toHaveBeenCalledWith('lingolocal-query-cache');
  });

  it('should handle errors during logout gracefully', async () => {
    // Mock clearAll to throw an error
    vi.mocked(offlineCacheService.clearAll).mockRejectedValueOnce(
      new Error('IndexedDB error')
    );

    const { result } = renderHook(() => useLogout(), { wrapper });

    await expect(result.current.logout()).rejects.toThrow('IndexedDB error');
  });

  it('should log success message on successful logout', async () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();

    expect(consoleSpy).toHaveBeenCalledWith(
      'Logout: All user data cleared successfully'
    );

    consoleSpy.mockRestore();
  });

  it('should log error message on logout failure', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('Logout failed');

    vi.mocked(offlineCacheService.clearAll).mockRejectedValueOnce(error);

    const { result } = renderHook(() => useLogout(), { wrapper });

    await expect(result.current.logout()).rejects.toThrow('Logout failed');

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Error during logout data clearing:',
      error
    );

    consoleErrorSpy.mockRestore();
  });

  it('should be callable multiple times', async () => {
    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();
    await result.current.logout();

    expect(offlineCacheService.clearAll).toHaveBeenCalledTimes(2);
  });

  it('should clear query cache even if it contains multiple queries', async () => {
    // Add multiple queries to the cache
    queryClient.setQueryData(['query1'], { data: 'data1' });
    queryClient.setQueryData(['query2'], { data: 'data2' });
    queryClient.setQueryData(['query3'], { data: 'data3' });

    expect(queryClient.getQueryData(['query1'])).toBeDefined();
    expect(queryClient.getQueryData(['query2'])).toBeDefined();
    expect(queryClient.getQueryData(['query3'])).toBeDefined();

    const { result } = renderHook(() => useLogout(), { wrapper });

    await result.current.logout();

    // All queries should be cleared
    expect(queryClient.getQueryData(['query1'])).toBeUndefined();
    expect(queryClient.getQueryData(['query2'])).toBeUndefined();
    expect(queryClient.getQueryData(['query3'])).toBeUndefined();
  });
});
