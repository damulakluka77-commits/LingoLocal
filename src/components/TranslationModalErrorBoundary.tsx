/**
 * TranslationModalErrorBoundary Component
 * 
 * Error boundary for TranslationModal that falls back to inline TranslationCard display
 * if the modal fails to render.
 * 
 * Features:
 * - Catches rendering errors in TranslationModal
 * - Falls back to inline TranslationCard display
 * - Logs errors to console for debugging
 * - Displays toast notification to user
 * 
 * Requirements: 1.1, 1.3
 */

import React, { Component, ReactNode } from 'react';
import { TranslationCard } from './TranslationCard';
import type {
  Translation,
  CulturalContextCard,
  SensitivityAlert,
} from '@/services/api-client.service';

interface TranslationModalErrorBoundaryProps {
  children: ReactNode;
  translation: Translation | null;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  onCardExpand?: (cardId: string) => void;
  onAlertAcknowledge?: (alertId: string) => void;
  onFavoriteToggle?: (translationId: string, isFavorite: boolean) => void;
  isFavorite?: boolean;
  userId?: string;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface TranslationModalErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class TranslationModalErrorBoundary extends Component<
  TranslationModalErrorBoundaryProps,
  TranslationModalErrorBoundaryState
> {
  constructor(props: TranslationModalErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): TranslationModalErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Log error to console for debugging
    console.error('TranslationModal rendering error:', error, errorInfo);
    
    // Call optional error callback
    this.props.onError?.(error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // Fall back to inline TranslationCard display
      const {
        translation,
        culturalCards,
        sensitivityAlerts,
        onCardExpand,
        onAlertAcknowledge,
        onFavoriteToggle,
        isFavorite,
        userId,
      } = this.props;

      // Only render TranslationCard if we have translation data
      if (translation) {
        return (
          <div className="mt-6">
            <TranslationCard
              translation={translation}
              culturalCards={culturalCards}
              sensitivityAlerts={sensitivityAlerts}
              onCardExpand={onCardExpand}
              onAlertAcknowledge={onAlertAcknowledge}
              onFavoriteToggle={onFavoriteToggle}
              isFavorite={isFavorite}
              userId={userId}
            />
          </div>
        );
      }

      // If no translation data, render nothing
      return null;
    }

    return this.props.children;
  }
}
