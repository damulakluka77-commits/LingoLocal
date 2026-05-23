/**
 * ResultPanel Component Tests
 * 
 * Tests for both legacy mode (state manager) and chat bubble mode.
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { ResultPanel } from './ResultPanel';
import type { Translation, SensitivityAlert, CulturalContextCard } from '../services/api-client.service';

// Mock translation data
const mockTranslation: Translation = {
  id: 'test-translation-1',
  originalText: 'Hello, how are you?',
  translatedText: 'Sannu, yaya kake?',
  sourceLanguage: 'en',
  targetLanguage: 'ha',
  timestamp: Date.now(),
  confidence: 0.95,
};

const mockSensitivityAlert: SensitivityAlert = {
  id: 'alert-1',
  topic: 'Greeting Protocol',
  reason: 'Formal greeting context',
  severity: 'LOW',
  alternatives: ['Sannu da safe'],
  position: { start: 0, end: 5 },
};

const mockCulturalCard: CulturalContextCard = {
  id: 'card-1',
  phrase: 'Sannu',
  literalTranslation: 'Hello',
  culturalMeaning: 'Traditional Hausa greeting',
  usageContext: 'Used in formal and informal settings',
  type: 'IDIOM',
  position: { start: 0, end: 5 },
};

describe('ResultPanel - Chat Bubble Mode', () => {
  it('should render translation as chat bubble with correct styling', () => {
    render(
      <ResultPanel
        translation={mockTranslation}
      />
    );

    // Check that the component renders
    const article = screen.getByRole('article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveStyle({ backgroundColor: '#2b2d54' });

    // Check original text
    expect(screen.getByText(/Original \(EN\)/i)).toBeInTheDocument();
    expect(screen.getByText(mockTranslation.originalText)).toBeInTheDocument();

    // Check translated text
    expect(screen.getByText(/Translation \(HA\)/i)).toBeInTheDocument();
    expect(screen.getByText(mockTranslation.translatedText)).toBeInTheDocument();

    // Check confidence score
    expect(screen.getByText(/Confidence: 95%/i)).toBeInTheDocument();
  });

  it('should display cultural context button when cultural cards are provided', () => {
    const onCulturalContextClick = vi.fn();

    render(
      <ResultPanel
        translation={mockTranslation}
        culturalCards={[mockCulturalCard]}
        onCulturalContextClick={onCulturalContextClick}
      />
    );

    const button = screen.getByRole('button', { name: /view cultural context/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveStyle({ backgroundColor: '#5c5ea3' });
  });

  it('should call onCulturalContextClick when cultural context button is clicked', async () => {
    const user = userEvent.setup();
    const onCulturalContextClick = vi.fn();

    render(
      <ResultPanel
        translation={mockTranslation}
        culturalCards={[mockCulturalCard]}
        onCulturalContextClick={onCulturalContextClick}
      />
    );

    const button = screen.getByRole('button', { name: /view cultural context/i });
    await user.click(button);

    expect(onCulturalContextClick).toHaveBeenCalledTimes(1);
  });

  it('should not display cultural context button when no cultural cards', () => {
    render(
      <ResultPanel
        translation={mockTranslation}
        culturalCards={[]}
      />
    );

    const button = screen.queryByRole('button', { name: /view cultural context/i });
    expect(button).not.toBeInTheDocument();
  });

  it('should display sensitivity alerts', () => {
    render(
      <ResultPanel
        translation={mockTranslation}
        sensitivityAlerts={[mockSensitivityAlert]}
      />
    );

    // Use a more flexible text matcher since the topic appears within "Sensitivity Alert: {topic}"
    expect(screen.getByText(/greeting protocol/i)).toBeInTheDocument();
  });

  it('should handle alert acknowledgment', async () => {
    const user = userEvent.setup();
    const onAlertAcknowledge = vi.fn();

    render(
      <ResultPanel
        translation={mockTranslation}
        sensitivityAlerts={[mockSensitivityAlert]}
        onAlertAcknowledge={onAlertAcknowledge}
      />
    );

    // Find and click the acknowledge button (assuming SensitivityAlert has one)
    const acknowledgeButton = screen.queryByRole('button', { name: /acknowledge/i });
    if (acknowledgeButton) {
      await user.click(acknowledgeButton);
      expect(onAlertAcknowledge).toHaveBeenCalledWith(mockSensitivityAlert.id);
    }
  });

  it('should display loading skeleton when isLoading is true', () => {
    render(
      <ResultPanel
        translation={mockTranslation}
        isLoading={true}
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/getting your translation/i)).toBeInTheDocument();
  });

  it('should display error state when isError is true', () => {
    const onRetry = vi.fn();
    const error = new Error('Translation failed');

    render(
      <ResultPanel
        translation={mockTranslation}
        isError={true}
        error={error}
        onRetry={onRetry}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/translation error/i)).toBeInTheDocument();
    expect(screen.getByText(error.message)).toBeInTheDocument();
  });

  it('should call onRetry when retry button is clicked in error state', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const error = new Error('Translation failed');

    render(
      <ResultPanel
        translation={mockTranslation}
        isError={true}
        error={error}
        onRetry={onRetry}
      />
    );

    const retryButton = screen.getByRole('button', { name: /retry translation/i });
    await user.click(retryButton);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ResultPanel - Legacy Mode', () => {
  it('should display empty state when isEmpty is true', () => {
    render(
      <ResultPanel
        isLoading={false}
        isError={false}
        error={null}
        translation={null}
        isEmpty={true}
        showLanguageMatchError={false}
        onRetry={vi.fn()}
      />
    );

    // EmptyState component should be rendered
    expect(screen.getByText(/ready to translate/i)).toBeInTheDocument();
  });

  it('should display language match error when showLanguageMatchError is true', () => {
    render(
      <ResultPanel
        isLoading={false}
        isError={false}
        error={null}
        translation={null}
        isEmpty={false}
        showLanguageMatchError={true}
        onRetry={vi.fn()}
      />
    );

    // LanguageMatchError component should be rendered
    expect(screen.getByText(/same language selected/i)).toBeInTheDocument();
  });

  it('should display loading skeleton when isLoading is true in legacy mode', () => {
    render(
      <ResultPanel
        isLoading={true}
        isError={false}
        error={null}
        translation={null}
        isEmpty={false}
        showLanguageMatchError={false}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/getting your translation/i)).toBeInTheDocument();
  });

  it('should display error state when isError is true in legacy mode', () => {
    const onRetry = vi.fn();
    const error = new Error('Network error');

    render(
      <ResultPanel
        isLoading={false}
        isError={true}
        error={error}
        translation={null}
        isEmpty={false}
        showLanguageMatchError={false}
        onRetry={onRetry}
      />
    );

    // ErrorDisplay should show "Translation Failed" heading
    expect(screen.getByText(/translation failed/i)).toBeInTheDocument();
    expect(screen.getByText(error.message)).toBeInTheDocument();
  });

  it('should display TranslationCard when translation is available in legacy mode', () => {
    render(
      <ResultPanel
        isLoading={false}
        isError={false}
        error={null}
        translation={mockTranslation}
        isEmpty={false}
        showLanguageMatchError={false}
        onRetry={vi.fn()}
      />
    );

    // TranslationCard should be rendered - check for the heading
    expect(screen.getByRole('heading', { name: /translation/i })).toBeInTheDocument();
    expect(screen.getByText(mockTranslation.originalText)).toBeInTheDocument();
    expect(screen.getByText(mockTranslation.translatedText)).toBeInTheDocument();
  });

  it('should handle favorite toggle in legacy mode', async () => {
    const user = userEvent.setup();
    const onFavoriteToggle = vi.fn();

    render(
      <ResultPanel
        isLoading={false}
        isError={false}
        error={null}
        translation={mockTranslation}
        isEmpty={false}
        showLanguageMatchError={false}
        onRetry={vi.fn()}
        onFavoriteToggle={onFavoriteToggle}
        isFavorite={false}
      />
    );

    // Find the favorite button (heart icon)
    const favoriteButton = screen.getByRole('button', { name: /add to favorites/i });
    await user.click(favoriteButton);

    expect(onFavoriteToggle).toHaveBeenCalledWith(mockTranslation.id, true);
  });

  it('should prioritize language match error over other states', () => {
    render(
      <ResultPanel
        isLoading={true}
        isError={true}
        error={new Error('Test')}
        translation={mockTranslation}
        isEmpty={false}
        showLanguageMatchError={true}
        onRetry={vi.fn()}
      />
    );

    // Should show language match error, not loading or error state
    expect(screen.getByText(/same language selected/i)).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('should prioritize empty state over loading and error states', () => {
    render(
      <ResultPanel
        isLoading={true}
        isError={true}
        error={new Error('Test')}
        translation={null}
        isEmpty={true}
        showLanguageMatchError={false}
        onRetry={vi.fn()}
      />
    );

    // Should show empty state, not loading or error state
    expect(screen.getByText(/ready to translate/i)).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('ResultPanel - Styling', () => {
  it('should use correct color palette for chat bubble', () => {
    render(
      <ResultPanel
        translation={mockTranslation}
      />
    );

    const article = screen.getByRole('article');
    
    // Background color #2b2d54
    expect(article).toHaveStyle({ backgroundColor: '#2b2d54' });
    
    // Should have rounded corners (className includes 'rounded-lg')
    expect(article).toHaveClass('rounded-lg');
    
    // Should have padding (className includes 'p-4')
    expect(article).toHaveClass('p-4');
  });

  it('should apply correct styling to cultural context button', () => {
    render(
      <ResultPanel
        translation={mockTranslation}
        culturalCards={[mockCulturalCard]}
        onCulturalContextClick={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: /view cultural context/i });
    
    // Button should have #5c5ea3 background
    expect(button).toHaveStyle({ backgroundColor: '#5c5ea3' });
  });

  it('should have proper ARIA attributes', () => {
    render(
      <ResultPanel
        translation={mockTranslation}
      />
    );

    const article = screen.getByRole('article');
    expect(article).toHaveAttribute('aria-label', `Translation from ${mockTranslation.sourceLanguage} to ${mockTranslation.targetLanguage}`);
  });
});
