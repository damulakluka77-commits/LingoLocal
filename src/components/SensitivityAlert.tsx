/**
 * SensitivityAlert Component
 * 
 * Displays warnings about culturally sensitive topics with distinct urgent styling.
 * 
 * Features:
 * - Display topic, reason, severity, and alternatives
 * - Implement distinct urgent styling based on severity
 * - Highlight relevant text portion
 * - Add acknowledgment button with logging
 * - Use Shadcn UI Alert component
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 16.6
 */

import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import type { SensitivityAlert as SensitivityAlertType, AlertAcknowledgmentLog } from '../services/api-client.service';
import { apiClient } from '../services/api-client.service';

interface SensitivityAlertProps {
  alert: SensitivityAlertType;
  onAcknowledge: (alertId: string) => void;
  highlightedText?: string;
  userId?: string;
}

/**
 * Get icon and styling based on severity level
 */
const getSeverityConfig = (severity: SensitivityAlertType['severity']) => {
  switch (severity) {
    case 'HIGH':
      return {
        icon: AlertTriangle,
        variant: 'destructive' as const,
        iconColor: 'text-destructive',
        badgeColor: 'bg-destructive/10 text-destructive border-destructive/20',
        label: 'High Severity',
      };
    case 'MEDIUM':
      return {
        icon: AlertCircle,
        variant: 'default' as const,
        iconColor: 'text-amber-600 dark:text-amber-400',
        badgeColor: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        label: 'Medium Severity',
      };
    case 'LOW':
      return {
        icon: Info,
        variant: 'default' as const,
        iconColor: 'text-blue-600 dark:text-blue-400',
        badgeColor: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        label: 'Low Severity',
      };
    default:
      return {
        icon: Info,
        variant: 'default' as const,
        iconColor: 'text-muted-foreground',
        badgeColor: 'bg-muted text-muted-foreground border-muted',
        label: 'Notice',
      };
  }
};

/**
 * Log acknowledgment for analytics and compliance
 * Requirement 4.5, 16.6: Log acknowledgment with language and cultural context metadata
 */
const logAcknowledgment = async (alert: SensitivityAlertType, userId?: string) => {
  const logEntry: AlertAcknowledgmentLog = {
    alertId: alert.id,
    topic: alert.topic,
    severity: alert.severity,
    action: 'acknowledged',
    timestamp: Date.now().toString(),
    userId,
    // Nigerian cultural metadata (Requirement 16.6)
    language: alert.language,
    culturalContext: alert.culturalContext,
  };

  // Log to console for debugging
  console.log('[SensitivityAlert] Acknowledgment:', logEntry);

  // Send to backend for persistent storage
  try {
    await apiClient.logAlertAcknowledgment(logEntry);
  } catch (error) {
    console.error('[SensitivityAlert] Failed to log acknowledgment:', error);
    // Don't throw - acknowledgment logging failure shouldn't block the UI
  }
};

/**
 * SensitivityAlert Component
 * 
 * Displays culturally sensitive content warnings with appropriate styling
 * and provides alternatives for better communication.
 */
export const SensitivityAlert: React.FC<SensitivityAlertProps> = ({
  alert,
  onAcknowledge,
  highlightedText,
  userId,
}) => {
  const severityConfig = getSeverityConfig(alert.severity);
  const Icon = severityConfig.icon;

  const handleAcknowledge = () => {
    // Call parent callback synchronously
    onAcknowledge(alert.id);
    
    // Log the acknowledgment asynchronously (Requirement 4.5, 16.6)
    // Don't await - logging happens in background
    logAcknowledgment(alert, userId);
  };

  return (
    <Alert
      variant={severityConfig.variant}
      className={`relative ${alert.severity === 'HIGH' ? 'border-2 shadow-md' : ''}`}
      role="alert"
      aria-live={alert.severity === 'HIGH' ? 'assertive' : 'polite'}
      aria-labelledby={`alert-${alert.id}-title`}
      aria-describedby={`alert-${alert.id}-description`}
    >
      <Icon className={severityConfig.iconColor} aria-hidden="true" />
      
      <div className="space-y-3">
        {/* Alert Header with Severity Badge */}
        <div className="flex items-start justify-between gap-2">
          <AlertTitle className="flex items-center gap-2 flex-wrap" id={`alert-${alert.id}-title`}>
            <span>Sensitivity Alert: {alert.topic}</span>
            <span 
              className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${severityConfig.badgeColor}`}
              aria-label={`Severity level: ${severityConfig.label}`}
            >
              {severityConfig.label}
            </span>
          </AlertTitle>
        </div>

        <AlertDescription id={`alert-${alert.id}-description`}>
          {/* Reason for Sensitivity (Requirement 4.2) */}
          <div className="space-y-2">
            <p className="font-medium">{alert.reason}</p>

            {/* Highlighted Text Portion (Requirement 4.3) */}
            {highlightedText && (
              <div className="mt-2 p-2 rounded bg-muted/50 border border-muted" role="region" aria-label="Relevant text excerpt">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Relevant text:
                </p>
                <p className="text-sm italic">&ldquo;{highlightedText}&rdquo;</p>
              </div>
            )}

            {/* Suggested Alternatives (Requirement 4.2) */}
            {alert.alternatives.length > 0 && (
              <div className="mt-3" role="region" aria-labelledby={`alert-${alert.id}-alternatives-heading`}>
                <p className="text-sm font-semibold mb-2" id={`alert-${alert.id}-alternatives-heading`}>Suggested alternatives:</p>
                <ul className="space-y-1.5" aria-label="Alternative phrases">
                  {alert.alternatives.map((alternative, index) => (
                    <li
                      key={index}
                      className="text-sm pl-4 relative before:content-['→'] before:absolute before:left-0 before:text-primary"
                    >
                      {alternative}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Acknowledgment Button (Requirement 4.5) */}
            <div className="mt-4 flex justify-end">
              <Button
                variant={alert.severity === 'HIGH' ? 'default' : 'outline'}
                size="sm"
                onClick={handleAcknowledge}
                className="min-w-[120px]"
                aria-label={`Acknowledge ${alert.topic} sensitivity alert`}
              >
                Acknowledge
              </Button>
            </div>
          </div>
        </AlertDescription>
      </div>
    </Alert>
  );
};
