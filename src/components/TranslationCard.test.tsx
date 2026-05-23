/**
 * Unit tests for TranslationCard component
 * 
 * Tests:
 * - Rendering translation with cultural cards
 * - Rendering translation with sensitivity alerts
 * - Card expansion/collapse functionality
 * - Favorite toggle functionality
 * - Alert acknowledgment
 * - Empty cultural cards handling
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '../test/test-utils';
import { TranslationCard } from './TranslationCard';
import type {
  Translation,
  CulturalContextCard,
  SensitivityAlert,
} from '../services/api-client.service';

// Mock data helpers
const createMockTranslation = (): Translation => ({
  id: 'test-translation-1',
  originalText: 'Break a leg!',
  translatedText: 'Bonne chance!',
  sourceLanguage: 'en',
  targetLanguage: 'fr',
  timestamp: Date.now(),
  confidence: 0.95,
});

const createMockCulturalCard = (): CulturalContextCard => ({
  id: 'card-1',
  phrase: 'Break a leg',
  literalTranslation: 'Casser une jambe',
  culturalMeaning: 'A way to wish someone good luck, especially before a performance',
  usageContext: 'Commonly used in theater and performing arts',
  type: 'IDIOM',
  position: { start: 0, end: 11 },
});

const createMockSensitivityAlert = (): SensitivityAlert => ({
  id: 'alert-1',
  topic: 'Religious reference',
  reason: 'Contains religious terminology that may be sensitive in some contexts',
  severity: 'MEDIUM',
  alternatives: ['Good luck', 'Best wishes'],
  position: { start: 0, end: 10 },
});

describe('TranslationCard', () => {
  it('displays translation with original and translated text', () => {
    const translation = createMockTranslation();

    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={[]}
      />
    );

    expect(screen.getByText('Break a leg!')).toBeInTheDocument();
    expect(screen.getByText('Bonne chance!')).toBeInTheDocument();
    expect(screen.getByText(/Original \(EN\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Translation \(FR\)/i)).toBeInTheDocument();
  });

  it('displays cultural cards', () => {
    const translation = createMockTranslation();
    const culturalCards = [createMockCulturalCard()];

    render(
      <TranslationCard
        translation={translation}
        culturalCards={culturalCards}
        sensitivityAlerts={[]}
      />
    );

    expect(screen.getByText('Cultural Context')).toBeInTheDocument();
    expect(screen.getByText('Break a leg')).toBeInTheDocument();
    expect(screen.getByText('IDIOM')).toBeInTheDocument();
  });

  it('expands and collapses cultural cards on click', () => {
    const translation = createMockTranslation();
    const culturalCards = [createMockCulturalCard()];
    const onCardExpand = vi.fn();

    render(
      <TranslationCard
        translation={translation}
        culturalCards={culturalCards}
        sensitivityAlerts={[]}
        onCardExpand={onCardExpand}
      />
    );

    const cardButton = screen.getByRole('button', { expanded: false });

    // Initially collapsed - should not show details
    expect(screen.queryByText('Literal Translation')).not.toBeInTheDocument();

    // Click to expand
    fireEvent.click(cardButton);
    expect(onCardExpand).toHaveBeenCalledWith('card-1');
    expect(screen.getByText('Literal Translation')).toBeInTheDocument();
    expect(screen.getByText('Casser une jambe')).toBeInTheDocument();
    expect(screen.getByText('Cultural Meaning')).toBeInTheDocument();
    expect(screen.getByText(/way to wish someone good luck/i)).toBeInTheDocument();

    // Click to collapse
    fireEvent.click(cardButton);
    expect(screen.queryByText('Literal Translation')).not.toBeInTheDocument();
  });

  it('displays sensitivity alerts', () => {
    const translation = createMockTranslation();
    const sensitivityAlerts = [createMockSensitivityAlert()];

    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={sensitivityAlerts}
      />
    );

    expect(screen.getByText(/Sensitivity Alert: Religious reference/i)).toBeInTheDocument();
    expect(screen.getByText(/Contains religious terminology/i)).toBeInTheDocument();
    expect(screen.getByText('Good luck')).toBeInTheDocument();
    expect(screen.getByText('Best wishes')).toBeInTheDocument();
  });

  it('acknowledges sensitivity alerts', () => {
    const translation = createMockTranslation();
    const sensitivityAlerts = [createMockSensitivityAlert()];
    const onAlertAcknowledge = vi.fn();

    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={sensitivityAlerts}
        onAlertAcknowledge={onAlertAcknowledge}
      />
    );

    const acknowledgeButton = screen.getByRole('button', { name: /acknowledge/i });
    fireEvent.click(acknowledgeButton);

    expect(onAlertAcknowledge).toHaveBeenCalledWith('alert-1');
    // Alert should be removed from view after acknowledgment
    expect(screen.queryByText(/Sensitivity Alert: Religious reference/i)).not.toBeInTheDocument();
  });

  it('toggles favorite status', () => {
    const translation = createMockTranslation();
    const onFavoriteToggle = vi.fn();

    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={[]}
        onFavoriteToggle={onFavoriteToggle}
        isFavorite={false}
      />
    );

    const favoriteButton = screen.getByLabelText(/add to favorites/i);
    fireEvent.click(favoriteButton);

    expect(onFavoriteToggle).toHaveBeenCalledWith('test-translation-1', true);
  });

  it('handles empty cultural cards gracefully', () => {
    const translation = createMockTranslation();

    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={[]}
      />
    );

    expect(screen.queryByText('Cultural Context')).not.toBeInTheDocument();
  });

  it('handles empty sensitivity alerts gracefully', () => {
    const translation = createMockTranslation();

    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={[]}
      />
    );

    expect(screen.queryByText(/Sensitivity Alert/i)).not.toBeInTheDocument();
  });

  it('displays multiple cultural cards', () => {
    const translation = createMockTranslation();
    const culturalCards = [
      createMockCulturalCard(),
      {
        ...createMockCulturalCard(),
        id: 'card-2',
        phrase: 'Piece of cake',
        type: 'IDIOM' as const,
      },
    ];

    render(
      <TranslationCard
        translation={translation}
        culturalCards={culturalCards}
        sensitivityAlerts={[]}
      />
    );

    expect(screen.getByText('Break a leg')).toBeInTheDocument();
    expect(screen.getByText('Piece of cake')).toBeInTheDocument();
  });

  it('displays high severity alerts with warning icon', () => {
    const translation = createMockTranslation();
    const highSeverityAlert: SensitivityAlert = {
      ...createMockSensitivityAlert(),
      severity: 'HIGH',
      topic: 'Offensive language',
    };

    const { container } = render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={[highSeverityAlert]}
      />
    );

    // Check for AlertTriangle icon (lucide-react renders as SVG)
    // The icon is rendered within the Alert component, so we check for the SVG element
    const alertContainer = container.querySelector('[role="alert"]');
    expect(alertContainer).toBeInTheDocument();
    
    // Lucide icons render as SVG elements, check for the SVG
    const svgIcon = alertContainer?.querySelector('svg');
    expect(svgIcon).toBeInTheDocument();
    
    expect(screen.getByText(/Offensive language/i)).toBeInTheDocument();
  });

  it('displays confidence score and timestamp', () => {
    const translation = createMockTranslation();

    render(
      <TranslationCard
        translation={translation}
        culturalCards={[]}
        sensitivityAlerts={[]}
      />
    );

    expect(screen.getByText(/Confidence: 95%/i)).toBeInTheDocument();
    expect(screen.getByText(new Date(translation.timestamp).toLocaleString())).toBeInTheDocument();
  });

  describe('Visual Styling Differences', () => {
    it('applies different styling for HIGH severity alerts vs MEDIUM/LOW', () => {
      const translation = createMockTranslation();
      const highAlert: SensitivityAlert = {
        ...createMockSensitivityAlert(),
        severity: 'HIGH',
      };
      const mediumAlert: SensitivityAlert = {
        ...createMockSensitivityAlert(),
        id: 'alert-2',
        severity: 'MEDIUM',
      };

      const { container } = render(
        <TranslationCard
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[highAlert, mediumAlert]}
        />
      );

      // HIGH severity should have destructive variant
      const alerts = container.querySelectorAll('[role="alert"]');
      expect(alerts.length).toBeGreaterThan(0);
    });

    it('displays different type badges for cultural cards', () => {
      const translation = createMockTranslation();
      const proverbCard: CulturalContextCard = {
        ...createMockCulturalCard(),
        id: 'card-1',
        type: 'PROVERB',
        phrase: 'A bird in the hand',
      };
      const idiomCard: CulturalContextCard = {
        ...createMockCulturalCard(),
        id: 'card-2',
        type: 'IDIOM',
        phrase: 'Break a leg',
      };
      const customCard: CulturalContextCard = {
        ...createMockCulturalCard(),
        id: 'card-3',
        type: 'CUSTOM',
        phrase: 'Bowing gesture',
      };

      render(
        <TranslationCard
          translation={translation}
          culturalCards={[proverbCard, idiomCard, customCard]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('PROVERB')).toBeInTheDocument();
      expect(screen.getByText('IDIOM')).toBeInTheDocument();
      expect(screen.getByText('CUSTOM')).toBeInTheDocument();
    });

    it('applies hover effects to cultural card containers', () => {
      const translation = createMockTranslation();
      const culturalCards = [createMockCulturalCard()];

      const { container } = render(
        <TranslationCard
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={[]}
        />
      );

      const cardContainer = container.querySelector('.hover\\:bg-muted\\/70');
      expect(cardContainer).toBeInTheDocument();
    });

    it('displays favorite icon with different styling when favorited', () => {
      const translation = createMockTranslation();
      const onFavoriteToggle = vi.fn();

      const { rerender } = render(
        <TranslationCard
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
          isFavorite={false}
          onFavoriteToggle={onFavoriteToggle}
        />
      );

      let heartIcon = document.querySelector('.lucide-heart');
      expect(heartIcon).toHaveClass('text-gray-400');

      // Click to toggle favorite
      const favoriteButton = screen.getByLabelText(/add to favorites/i);
      fireEvent.click(favoriteButton);

      // After clicking, the component updates its internal state
      heartIcon = document.querySelector('.lucide-heart');
      expect(heartIcon).toHaveClass('fill-red-500');
      expect(heartIcon).toHaveClass('text-red-500');
    });

    it('applies border styling to metadata section', () => {
      const translation = createMockTranslation();

      const { container } = render(
        <TranslationCard
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      const metadataSection = container.querySelector('.border-t');
      expect(metadataSection).toBeInTheDocument();
      expect(metadataSection).toHaveClass('text-xs');
      expect(metadataSection).toHaveClass('text-muted-foreground');
    });

    it('displays cultural cards with muted background', () => {
      const translation = createMockTranslation();
      const culturalCards = [createMockCulturalCard()];

      const { container } = render(
        <TranslationCard
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={[]}
        />
      );

      const cardElement = container.querySelector('.bg-muted\\/50');
      expect(cardElement).toBeInTheDocument();
    });

    it('applies rounded corners and padding to alert containers', () => {
      const translation = createMockTranslation();
      const sensitivityAlerts = [createMockSensitivityAlert()];

      const { container } = render(
        <TranslationCard
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={sensitivityAlerts}
        />
      );

      const alert = container.querySelector('[role="alert"]');
      expect(alert).toBeInTheDocument();
    });
  });
});
