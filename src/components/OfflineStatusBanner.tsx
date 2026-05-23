/**
 * OfflineStatusBanner Component
 * 
 * Displays connectivity status, queued requests count, and retry functionality.
 * Validates: Requirements 6.7, 11.2
 */

import { type FC } from 'react';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useOfflineStatus } from '@/hooks/useOfflineStatus';

export const OfflineStatusBanner: FC = () => {
  const { isOnline, queuedRequestsCount, syncQueue, isSyncing } = useOfflineStatus();

  // Don't show banner when online and no queued requests
  if (isOnline && queuedRequestsCount === 0) {
    return null;
  }

  return (
    <Alert
      variant={isOnline ? 'default' : 'destructive'}
      className="mb-4"
      data-testid="offline-status-banner"
    >
      {isOnline ? (
        <Wifi className="h-4 w-4" aria-hidden="true" />
      ) : (
        <WifiOff className="h-4 w-4" aria-hidden="true" />
      )}
      
      <AlertTitle>
        {isOnline ? 'Back Online' : 'You are offline'}
      </AlertTitle>
      
      <AlertDescription>
        <div className="flex items-center justify-between gap-4">
          <span>
            {isOnline ? (
              queuedRequestsCount > 0 ? (
                `${queuedRequestsCount} request${queuedRequestsCount === 1 ? '' : 's'} queued for sync`
              ) : (
                'All requests synced'
              )
            ) : (
              queuedRequestsCount > 0 ? (
                `${queuedRequestsCount} request${queuedRequestsCount === 1 ? '' : 's'} will sync when connection is restored`
              ) : (
                'Changes will sync when connection is restored'
              )
            )}
          </span>
          
          {isOnline && queuedRequestsCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={syncQueue}
              disabled={isSyncing}
              aria-label="Retry syncing queued requests"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Retry'}
            </Button>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
};
