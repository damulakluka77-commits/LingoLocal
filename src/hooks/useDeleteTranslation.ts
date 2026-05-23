/**
 * useDeleteTranslation Hook
 * 
 * Manages translation deletion from both DynamoDB and offline cache.
 * Uses TanStack Query mutation for optimistic updates and cache invalidation.
 * 
 * Features:
 * - Delete from DynamoDB via API
 * - Delete from IndexedDB offline cache
 * - Optimistic UI updates
 * - Automatic cache invalidation
 * - Error handling and rollback
 * 
 * Requirements: 8.7
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/api-client.service';
import { offlineCacheService } from '../services/offline-cache.service';
import type { Translation } from '../services/api-client.service';

export interface UseDeleteTranslationResult {
  deleteTranslation: (translationId: string) => Promise<void>;
  isDeleting: boolean;
  isError: boolean;
  error: Error | null;
}

/**
 * Hook for deleting translations from both backend and cache
 * 
 * Implements Property 37: Translation Deletion Consistency
 * For any translation deleted by a user, it should be removed from both DynamoDB and the Offline_Cache.
 * 
 * @returns Mutation function and state for translation deletion
 * 
 * @example
 * ```tsx
 * const { deleteTranslation, isDeleting } = useDeleteTranslation();
 * 
 * const handleDelete = async (id: string) => {
 *   if (confirm('Delete this translation?')) {
 *     await deleteTranslation(id);
 *   }
 * };
 * ```
 */
export const useDeleteTranslation = (): UseDeleteTranslationResult => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (translationId: string) => {
      // Delete from both DynamoDB and offline cache
      await Promise.all([
        apiClient.deleteTranslation(translationId),
        offlineCacheService.deleteTranslation(translationId),
      ]);
    },
    onMutate: async (translationId: string) => {
      // Cancel any outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: ['translationHistory'] });

      // Snapshot the previous value for rollback
      const previousHistory = queryClient.getQueriesData({ queryKey: ['translationHistory'] });

      // Optimistically update the cache by removing the translation
      queryClient.setQueriesData<{ translations: Translation[]; count: number }>(
        { queryKey: ['translationHistory'] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            translations: old.translations.filter((t) => t.id !== translationId),
            count: old.count - 1,
          };
        }
      );

      return { previousHistory };
    },
    onError: (error, translationId, context) => {
      // Rollback to previous state on error
      if (context?.previousHistory) {
        context.previousHistory.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      console.error('Failed to delete translation:', error);
    },
    onSuccess: () => {
      // Invalidate and refetch history queries to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['translationHistory'] });
    },
  });

  return {
    deleteTranslation: mutation.mutateAsync,
    isDeleting: mutation.isPending,
    isError: mutation.isError,
    error: mutation.error,
  };
};
