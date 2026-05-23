/**
 * RateLimitStatusBanner Component
 * 
 * Displays rate limit status, queued requests count, and estimated retry time.
 * Validates: Requirement 11.3
 */

import { FC } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useRateLimitHandler } from '@/hooks/useRateLimitHandler';

export const RateLimitStatusBanner: FC = () => {
  const { queuedCount, nextRetryTime } = useRateLimitHandler();

  // Don't show banner when no rate-limited requests
  if (queuedCount === 0) {
    return null;
  }

  // Calculate display time
  const retrySeconds = nextRetryTime ? Math.ceil(nextRetryTime / 1000) : 0;
  const retryMinutes = Math.floor(retrySeconds / 60);
  const remainingSeconds = retrySeconds % 60;

  const timeDisplay = retryMinutes > 0
    ? `${retryMinutes}m ${remainingSeconds}s`
    : `${retrySeconds}s`;

  return (
    <Alert
      variant="warning"
      className="mb-4"
      data-testid="rate-limit-status-banner"
    >
      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
      
      <AlertTitle>
        Rate Limit Active
      </AlertTitle>
      
      <AlertDescription>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>
            {queuedCount} request{queuedCount === 1 ? '' : 's'} queued.
            {retrySeconds > 0 && (
              <> Next retry in approximately {timeDisplay}.</>
            )}
          </span>
        </div>
      </AlertDescription>
    </Alert>
  );
};
