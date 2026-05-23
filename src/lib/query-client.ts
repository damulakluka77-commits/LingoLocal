import { QueryClient } from '@tanstack/react-query';

/**
 * Configure TanStack Query client with caching and deduplication settings
 * Requirements: 6.2, 10.7
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Cache translations for 1 hour (stale time)
      staleTime: 1000 * 60 * 60, // 1 hour
      // Keep data in cache for 24 hours
      gcTime: 1000 * 60 * 60 * 24, // 24 hours (formerly cacheTime)
      // Retry failed requests up to 3 times with exponential backoff
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Don't refetch on window focus by default (offline-first approach)
      refetchOnWindowFocus: false,
      // Refetch on reconnect to sync offline changes
      refetchOnReconnect: true,
      // Don't refetch on mount if data is fresh
      refetchOnMount: false,
    },
    mutations: {
      // Retry mutations up to 3 times
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
});
