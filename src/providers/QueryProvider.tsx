import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { queryClient } from '../lib/query-client';

/**
 * Create persister using localStorage for offline support
 * Requirements: 6.2, 10.7
 */
const persister = createSyncStoragePersister({
  storage: window.localStorage,
  key: 'lingolocal-query-cache',
});

interface QueryProviderProps {
  children: ReactNode;
}

/**
 * Query provider wrapper with persistence support
 * Enables offline-first caching and request deduplication
 */
export function QueryProvider({ children }: QueryProviderProps) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24, // 24 hours
        dehydrateOptions: {
          shouldDehydrateQuery: (query) => {
            // Only persist successful queries
            return query.state.status === 'success';
          },
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

/**
 * Alternative non-persisted provider for testing or when persistence is not needed
 */
export function SimpleQueryProvider({ children }: QueryProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
