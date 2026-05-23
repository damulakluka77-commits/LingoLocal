/**
 * useTranslationHistory Hook
 * 
 * Manages translation history retrieval with search, filtering, and pagination support.
 * Uses TanStack Query for efficient caching and state management.
 * 
 * Features:
 * - Search by text content
 * - Filter by language pair
 * - Pagination with cursor-based navigation
 * - Automatic caching with 5-minute stale time
 * - Offline support via cached data
 * 
 * Requirements: 8.3, 8.4
 */

import { useQuery } from '@tanstack/react-query';
import { 
  apiClient, 
  type HistoryResponse,
  type Translation
} from '../services/api-client.service';

export interface UseTranslationHistoryParams {
  limit?: number;
  searchQuery?: string;
  languageFilter?: {
    source?: string;
    target?: string;
  };
  lastEvaluatedKey?: string;
  enabled?: boolean;
}

export interface UseTranslationHistoryResult {
  translations: Translation[];
  lastEvaluatedKey?: string;
  count: number;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  hasNextPage: boolean;
}

/**
 * Hook for managing translation history with search, filter, and pagination
 * 
 * @param params - History query parameters including search, filters, and pagination
 * @returns Translation history with pagination support and loading states
 * 
 * @example
 * ```tsx
 * const { translations, hasNextPage, lastEvaluatedKey, isLoading } = useTranslationHistory({
 *   limit: 50,
 *   searchQuery: 'hello',
 *   languageFilter: { source: 'en', target: 'es' },
 *   enabled: true
 * });
 * ```
 */
export const useTranslationHistory = (
  params: UseTranslationHistoryParams = {}
): UseTranslationHistoryResult => {
  const {
    limit = 50,
    searchQuery,
    languageFilter,
    lastEvaluatedKey,
    enabled = true,
  } = params;

  const query = useQuery<HistoryResponse, Error>({
    queryKey: [
      'translationHistory',
      limit,
      searchQuery,
      languageFilter?.source,
      languageFilter?.target,
      lastEvaluatedKey,
    ],
    queryFn: async () => {
      return await apiClient.getTranslationHistory({
        limit,
        searchQuery,
        languageFilter,
        lastEvaluatedKey,
      });
    },
    enabled,
    // Cache configuration
    staleTime: 1000 * 60 * 5, // 5 minutes - data is considered fresh
    gcTime: 1000 * 60 * 30, // 30 minutes - keep in cache
    // Refetch on window focus to show latest history
    refetchOnWindowFocus: true,
    // Refetch on reconnect to sync offline changes
    refetchOnReconnect: true,
  });

  return {
    translations: query.data?.translations ?? [],
    lastEvaluatedKey: query.data?.lastEvaluatedKey,
    count: query.data?.count ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    hasNextPage: !!query.data?.lastEvaluatedKey,
  };
};
