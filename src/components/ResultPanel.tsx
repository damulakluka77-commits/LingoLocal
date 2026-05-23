/**
 * ResultPanel Component
 * 
 * Displays translation results as a chat bubble with modern styling.
 * Handles loading, error, and success states.
 * 
 * Features:
 * - Chat bubble styling with slate-800 background, rounded corners, padding
 * - Display translation results (source text, target text, detected language)
 * - Cultural context button integration
 * - Loading and error state handling
 * - Proper ARIA attributes for accessibility
 * - Backward compatibility with legacy state manager interface
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 */

import { useState } from 'react';
import { Button } from './ui/button';
import { SensitivityAlert as SensitivityAlertComponent } from './SensitivityAlert';
import { EmptyState } from './EmptyState';
import { LanguageMatchError } from './LanguageMatchError';
import { ErrorDisplay as LegacyErrorDisplay } from './ErrorDisplay';
import { TranslationCard } from './TranslationCard';
import type {
  Translation,
  SensitivityAlert,
  CulturalContextCard,
} from '../services/api-client.service';

/**
 * LoadingSkeleton Component
 * 
 * Displays animated loading state while waiting for translation API response.
 * Uses chat bubble styling to match ResultPanel appearance.
 * 
 * ARIA Attributes:
 * - role="status": Indicates this is a status update region
 * - aria-live="polite": Announces loading state without interrupting user
 */
export const LoadingSkeleton: React.FC = () => {
  return (
    <div 
      className="p-4 rounded-lg space-y-3 animate-pulse bg-slate-800"
      role="status" 
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading translation, please wait"
    >
      <div className="text-center py-4">
        <p className="text-gray-300">Getting your translation...</p>
      </div>
      
      {/* Original text skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-24 rounded bg-slate-700" />
        <div className="h-16 rounded bg-slate-700" />
      </div>
      
      {/* Translated text skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-24 rounded bg-slate-700" />
        <div className="h-16 rounded bg-slate-700" />
      </div>
      
      {/* Metadata skeleton */}
      <div className="flex justify-between pt-2 border-t border-slate-600">
        <div className="h-3 w-24 rounded bg-slate-700" />
        <div className="h-3 w-32 rounded bg-slate-700" />
      </div>
    </div>
  );
};

/**
 * ErrorDisplay Component for ResultPanel
 * 
 * Displays error messages in chat bubble style with retry functionality.
 * Handles network, rate limit, and server errors with user-friendly messages.
 */
interface ErrorDisplayProps {
  error: Error | null;
  onRetry: () => void;
}

/**
 * Determines user-friendly error message based on error type
 */
const getErrorMessage = (error: Error | null): string => {
  if (!error) {
    return 'Translation failed. Please try again.';
  }

  const errorMessage = error.message.toLowerCase();

  // Network error detection
  if (
    errorMessage.includes('network') ||
    errorMessage.includes('fetch') ||
    errorMessage.includes('connection') ||
    errorMessage.includes('offline')
  ) {
    return 'Unable to connect. Please check your internet connection.';
  }

  // Rate limit error detection
  if (
    errorMessage.includes('rate limit') ||
    errorMessage.includes('too many requests') ||
    errorMessage.includes('429')
  ) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  // Server error detection
  if (
    errorMessage.includes('server') ||
    errorMessage.includes('500') ||
    errorMessage.includes('503') ||
    errorMessage.includes('unavailable')
  ) {
    return 'Translation service unavailable. Please try again later.';
  }

  // Default fallback message
  return error.message || 'Translation failed. Please try again.';
};

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onRetry }) => {
  const errorMessage = getErrorMessage(error);
  
  return (
    <div
      className="p-4 rounded-lg space-y-3 bg-slate-800"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="text-red-400 font-medium">
        Translation Error
      </div>
      <div className="text-gray-300">
        {errorMessage}
      </div>
      <Button
        onClick={onRetry}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white"
        aria-label="Retry translation"
      >
        Retry Translation
      </Button>
    </div>
  );
};

// Legacy interface for backward compatibility with TranslationPage
interface LegacyResultPanelProps {
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  translation: Translation | null;
  sensitivityAlerts?: SensitivityAlert[];
  isEmpty: boolean;
  showLanguageMatchError: boolean;
  onRetry: () => void;
  onAlertAcknowledge?: (alertId: string) => void;
  onFavoriteToggle?: (translationId: string, isFavorite: boolean) => void;
  isFavorite?: boolean;
  userId?: string;
  // New props for chat bubble mode
  culturalCards?: never;
  onCulturalContextClick?: never;
}

// New interface for chat bubble mode
interface ChatBubbleResultPanelProps {
  translation: Translation;
  sensitivityAlerts?: SensitivityAlert[];
  culturalCards?: CulturalContextCard[];
  onCulturalContextClick?: () => void;
  onAlertAcknowledge?: (alertId: string) => void;
  userId?: string;
  isLoading?: boolean;
  isError?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  // Legacy props not used in chat bubble mode
  isEmpty?: never;
  showLanguageMatchError?: never;
  onFavoriteToggle?: never;
  isFavorite?: never;
}

type ResultPanelProps = LegacyResultPanelProps | ChatBubbleResultPanelProps;

/**
 * Type guard to check if props are for legacy mode
 */
function isLegacyMode(props: ResultPanelProps): props is LegacyResultPanelProps {
  return 'isEmpty' in props || 'showLanguageMatchError' in props;
}

/**
 * ResultPanel Component
 * 
 * Displays a single translation result as a chat bubble or manages translation states (legacy mode).
 * Uses #2b2d54 background with rounded corners and padding for chat bubble mode.
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 */
export const ResultPanel: React.FC<ResultPanelProps> = (props) => {
  // Legacy mode: state manager for TranslationPage
  if (isLegacyMode(props)) {
    const {
      isLoading,
      isError,
      error,
      translation,
      sensitivityAlerts = [],
      isEmpty,
      showLanguageMatchError,
      onRetry,
      onAlertAcknowledge,
      onFavoriteToggle,
      isFavorite,
      userId,
    } = props;

    // Priority order for state rendering:
    // 1. Language match error (highest priority - user needs to fix this)
    // 2. Empty state (no input to translate)
    // 3. Loading state (translation in progress)
    // 4. Error state (translation failed)
    // 5. Success state (translation available)

    if (showLanguageMatchError) {
      return (
        <div aria-live="polite">
          <LanguageMatchError />
        </div>
      );
    }

    if (isEmpty) {
      return <EmptyState />;
    }

    if (isLoading) {
      return <LoadingSkeleton />;
    }

    if (isError) {
      return <LegacyErrorDisplay error={error} onRetry={onRetry} />;
    }

    if (translation) {
      return (
        <div className='h-full' aria-live="polite" role="region" aria-label="Translation result">
          <TranslationCard
            translation={translation}
            sensitivityAlerts={sensitivityAlerts}
            onAlertAcknowledge={onAlertAcknowledge}
            onFavoriteToggle={onFavoriteToggle}
            isFavorite={isFavorite}
            userId={userId}
          />
        </div>
      );
    }

    // Fallback to empty state if no other condition matches
    return <EmptyState />;
  }

  // Chat bubble mode: display single translation as chat bubble
  const {
    translation,
    sensitivityAlerts = [],
    culturalCards = [],
    onCulturalContextClick,
    onAlertAcknowledge,
    userId,
    isLoading = false,
    isError = false,
    error = null,
    onRetry,
  } = props;

  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Set<string>>(new Set());

  const handleAlertAcknowledge = (alertId: string) => {
    setAcknowledgedAlerts((prev) => new Set(prev).add(alertId));
    onAlertAcknowledge?.(alertId);
  };

  // Handle loading state
  if (isLoading) {
    return <LoadingSkeleton />;
  }

  // Handle error state
  if (isError && onRetry) {
    return <ErrorDisplay error={error} onRetry={onRetry} />;
  }

  // Determine if cultural context button should be enabled
  const hasCulturalContext = culturalCards && culturalCards.length > 0;

  return (
    <div
      className="p-4 rounded-lg space-y-3 bg-slate-800"
      role="article"
      aria-label={`Translation from ${translation.sourceLanguage} to ${translation.targetLanguage}`}
      aria-describedby={`result-${translation.id}-content`}
    >
      {/* Original text */}
      <div className="space-y-1" id={`result-${translation.id}-content`}>
        <div className="text-xs uppercase tracking-wide text-gray-400" aria-label="Original language" id={`result-${translation.id}-source-label`}>
          Original ({translation.sourceLanguage.toUpperCase()})
        </div>
        <div className="text-gray-100" lang={translation.sourceLanguage} aria-labelledby={`result-${translation.id}-source-label`}>
          {translation.originalText}
        </div>
      </div>

      {/* Translated text */}
      <div className="space-y-1">
        <div className="text-xs uppercase tracking-wide text-gray-400" aria-label="Target language" id={`result-${translation.id}-target-label`}>
          Translation ({translation.targetLanguage.toUpperCase()})
        </div>
        <div className="text-gray-100 font-medium" lang={translation.targetLanguage} aria-labelledby={`result-${translation.id}-target-label`}>
          {translation.translatedText}
        </div>
      </div>

      {/* Sensitivity Alerts */}
      {sensitivityAlerts.length > 0 && (
        <div className="space-y-2" role="region" aria-label="Sensitivity alerts">
          {sensitivityAlerts
            .filter((alert) => !acknowledgedAlerts.has(alert.id))
            .map((alert) => (
              <SensitivityAlertComponent
                key={alert.id}
                alert={alert}
                onAcknowledge={handleAlertAcknowledge}
                userId={userId}
                highlightedText={
                  alert.position
                    ? translation.translatedText.substring(
                        alert.position.start,
                        alert.position.end
                      )
                    : undefined
                }
              />
            ))}
        </div>
      )}

      {/* Footer with metadata and cultural context button */}
      <div className="flex justify-between items-center pt-2 border-t border-slate-600">
        <div className="text-xs text-gray-400" aria-label={`Translation confidence: ${Math.round(translation.confidence * 100)} percent`}>
          Confidence: {Math.round(translation.confidence * 100)}%
        </div>
        {hasCulturalContext && onCulturalContextClick && (
          <button
            onClick={onCulturalContextClick}
            className="px-3 py-1 text-xs text-white rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 bg-blue-600 hover:bg-blue-700"
            aria-label="View cultural context for this translation"
            aria-describedby={`cultural-context-${translation.id}-description`}
            type="button"
          >
            Cultural Context
            <span id={`cultural-context-${translation.id}-description`} className="sr-only">
              Opens a dialog with cultural insights and context for this translation
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
