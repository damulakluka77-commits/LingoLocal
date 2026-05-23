/**
 * TranslationCard Component
 * 
 * Displays translation results with cultural context cards and sensitivity alerts.
 * 
 * Features:
 * - Display original and translated text
 * - Show cultural cards and sensitivity alerts
 * - Implement expand/collapse for cards
 * - Add favorite toggle button
 * 
 * Requirements: 3.1, 3.3, 8.6
 */

import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { SensitivityAlert as SensitivityAlertComponent } from './SensitivityAlert';
import type {
  Translation,
  SensitivityAlert,
} from '../services/api-client.service';

interface TranslationCardProps {
  translation: Translation;
  sensitivityAlerts: SensitivityAlert[];
  onAlertAcknowledge?: (alertId: string) => void;
  onFavoriteToggle?: (translationId: string, isFavorite: boolean) => void;
  isFavorite?: boolean;
  userId?: string;
}

export const TranslationCard: React.FC<TranslationCardProps> = ({
  translation,
  sensitivityAlerts,
  onAlertAcknowledge,
  onFavoriteToggle,
  isFavorite = false,
  userId,
}) => {
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Set<string>>(new Set());
  const [favorite, setFavorite] = useState(isFavorite);

  const handleAlertAcknowledge = (alertId: string) => {
    setAcknowledgedAlerts((prev) => new Set(prev).add(alertId));
    onAlertAcknowledge?.(alertId);
  };

  const handleFavoriteToggle = () => {
    const newFavoriteState = !favorite;
    setFavorite(newFavoriteState);
    onFavoriteToggle?.(translation.id, newFavoriteState);
  };

  return (
    <Card className="w-full h-full flex flex-col justify-between">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg">Translation</CardTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleFavoriteToggle}
            aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart
              className={`h-5 w-5 ${favorite ? 'fill-red-500 text-red-500' : 'text-gray-400'}`}
            />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Original Text */}
        <div className="space-y-2">
          <p className="text-base font-medium text-muted-foreground">
            Original ({translation.sourceLanguage.toUpperCase()})
          </p>
          <p className="text-lg">{translation.originalText}</p>
        </div>

        {/* Translated Text */}
        <div className="space-y-2">
          <p className="text-base font-medium text-muted-foreground">
            Translation ({translation.targetLanguage.toUpperCase()})
          </p>
          <p className="text-lg font-medium">{translation.translatedText}</p>
        </div>

        {/* Sensitivity Alerts */}
        {sensitivityAlerts.length > 0 && (
          <div className="space-y-2">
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

        {/* Metadata */}
        <div className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t">
          <span>
            Confidence: {Math.round(translation.confidence * 100)}%
          </span>
          <span>
            {new Date(translation.timestamp).toLocaleString()}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
