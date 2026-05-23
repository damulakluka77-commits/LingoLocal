/**
 * useTranslation Hook
 * 
 * Manages translation requests with caching and offline support using TanStack Query.
 * 
 * Features:
 * - Automatic caching with 1-hour stale time
 * - Conditional fetching with enabled flag
 * - Returns translation, cultural cards, and sensitivity alerts
 * - Integrates with offline queue when network unavailable
 * - Handles rate limiting with automatic queuing and retry
 * - Automatic request cancellation when component unmounts or query key changes
 * 
 * Requirements: 2.1, 3.1, 4.1, 10.1, 11.3
 */

import { useQuery } from '@tanstack/react-query';
import { 
  apiClient, 
  type TranslationResponse,
  type Translation,
  type CulturalContextCard,
  type SensitivityAlert,
  RateLimitError
} from '../services/api-client.service';
import { useRateLimitHandler } from './useRateLimitHandler';
import { generateRequestFingerprint } from '../lib/request-fingerprint';

export interface UseTranslationParams {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  enabled?: boolean;
  piiConsent?: boolean; // User consent for storing PII
}

export interface UseTranslationResult {
  translation: Translation | null;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  rateLimitInfo: {
    queuedCount: number;
    isProcessing: boolean;
    nextRetryTime: number | null;
  };
  piiDetected: boolean; // Indicates if PII was detected
  piiTypes: string[]; // Types of PII detected
}

/**
 * Hook for managing translation requests with caching
 * 
 * @param params - Translation parameters including text, languages, enabled flag, and PII consent
 * @returns Translation result with cultural context, PII detection, and loading states
 * 
 * @example
 * ```tsx
 * const { translation, culturalCards, sensitivityAlerts, isLoading, piiDetected } = useTranslation({
 *   text: 'Hello world',
 *   sourceLanguage: 'en',
 *   targetLanguage: 'es',
 *   enabled: true,
 *   piiConsent: false
 * });
 * ```
 */
export const useTranslation = (params: UseTranslationParams): UseTranslationResult => {
  const { text, sourceLanguage, targetLanguage, enabled = true, piiConsent = false } = params;
  const { queuedCount, isProcessing, nextRetryTime, handleRateLimit } = useRateLimitHandler();

  // Generate deterministic fingerprint for request deduplication
  // This ensures identical requests (after normalization) share the same cache entry
  const queryKey = generateRequestFingerprint(text, sourceLanguage, targetLanguage, piiConsent);

  const query = useQuery<TranslationResponse, Error>({
    queryKey,
    queryFn: async ({ signal }) => {
      const requestData = {
        text,
        sourceLanguage,
        targetLanguage,
        piiConsent,
      };

      try {
        return await apiClient.translateText(
          requestData,
          async (error: RateLimitError) => {
            // Handle rate limit by queuing the request
            await handleRateLimit(error, requestData);
          },
          signal
        );
      } catch (error) {
        // If it's a rate limit error, it's already been queued
        // Re-throw other errors
        if (!(error instanceof RateLimitError)) {
          throw error;
        }
        // For rate limit errors, return a placeholder response
        // The actual request will be processed from the queue
        throw error;
      }
    },
    // Only fetch if enabled and text is not empty
    enabled: enabled && text.trim().length > 0,
    // Cache configuration
    staleTime: 1000 * 60 * 60, // 1 hour - data is considered fresh
    gcTime: 1000 * 60 * 60 * 24, // 24 hours - keep in cache
    // Don't refetch on window focus (offline-first approach)
    refetchOnWindowFocus: false,
    // Refetch on reconnect to sync offline changes
    refetchOnReconnect: true,
    // Don't refetch on mount if data is fresh
    refetchOnMount: false,
    // Don't retry on rate limit errors (they're queued instead)
    retry: (failureCount, error) => {
      if (error instanceof RateLimitError) {
        return false;
      }
      return failureCount < 3;
    },
  });

  return {
    translation: query.data?.translation ?? null,
    culturalCards: query.data?.culturalCards ?? [],
    sensitivityAlerts: query.data?.sensitivityAlerts ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    rateLimitInfo: {
      queuedCount,
      isProcessing,
      nextRetryTime,
    },
    piiDetected: query.data?.piiDetected ?? false,
    piiTypes: query.data?.piiMatches?.map(m => m.type) ?? [],
  };
};
