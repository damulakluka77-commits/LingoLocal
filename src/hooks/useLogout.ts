/**
 * Logout Hook
 * Clears all user data on logout for security and privacy
 * Requirements: 12.6
 */

import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { offlineCacheService } from '../services/offline-cache.service';

/**
 * Hook to handle logout data clearing
 * Clears IndexedDB cache, localStorage sensitive data, and TanStack Query cache
 */
export function useLogout() {
  const queryClient = useQueryClient();

  const logout = useCallback(async () => {
    try {
      // 1. Clear IndexedDB cache (translations, culturalLexicon, offlineQueue)
      await offlineCacheService.clearAll();

      // 2. Clear TanStack Query cache
      queryClient.clear();

      // 3. Clear localStorage sensitive data
      // Remove query cache persister data
      localStorage.removeItem('lingolocal-query-cache');
      
      // Note: We preserve theme preference as it's not sensitive data
      // and provides better UX when user logs back in
      
      console.log('Logout: All user data cleared successfully');
    } catch (error) {
      console.error('Error during logout data clearing:', error);
      throw error;
    }
  }, [queryClient]);

  return { logout };
}
