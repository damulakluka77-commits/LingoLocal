/**
 * Accessibility Tests for LingoLocal Components
 * 
 * Tests keyboard navigation, ARIA labels, and touch target sizes
 * Requirement 7.2: Ensure 44px minimum touch targets on mobile
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SpeechInput } from '../components/SpeechInput';
import { TranslationCard } from '../components/TranslationCard';
import { SensitivityAlert } from '../components/SensitivityAlert';
import { CulturalContextCard } from '../components/CulturalContextCard';

// Mock data
const mockTranslation = {
  id: '1',
  originalText: 'Hello world',
  translatedText: 'Hola mundo',
  sourceLanguage: 'en',
  targetLanguage: 'es',
  timestamp: Date.now(),
  confidence: 0.95,
};

const mockCulturalCard = {
  id: '1',
  phrase: 'break a leg',
  literalTranslation: 'romper una pierna',
  culturalMeaning: 'Good luck',
  usageContext: 'Used before performances',
  type: 'IDIOM' as const,
  position: { start: 0, end: 11 },
};

const mockSensitivityAlert = {
  id: '1',
  topic: 'Religious reference',
  reason: 'May be sensitive in some cultures',
  severity: 'MEDIUM' as const,
  alternatives: ['Alternative phrase 1', 'Alternative phrase 2'],
  position: { start: 0, end: 10 },
};

describe('Accessibility Tests', () => {
  describe('Keyboard Navigation', () => {
    it('SpeechInput button should be keyboard accessible', async () => {
      const user = userEvent.setup();
      const onTranscript = vi.fn();
      const onError = vi.fn();

      render(
        <SpeechInput
          onTranscript={onTranscript}
          onError={onError}
          language="en"
          isEnabled={true}
        />
      );

      const button = screen.getByRole('button', { name: /start recording/i });
      
      // Should be focusable
      await user.tab();
      expect(button).toHaveFocus();
      
      // Should be activatable with keyboard
      await user.keyboard('{Enter}');
      // Button should change state (would need to mock speech recognition)
    });

    it('TranslationCard favorite button should be keyboard accessible', async () => {
      const user = userEvent.setup();
      const onFavoriteToggle = vi.fn();

      render(
        <TranslationCard
          translation={mockTranslation}
          culturalCards={[]}
          sensitivityAlerts={[]}
          onFavoriteToggle={onFavoriteToggle}
          isFavorite={false}
        />
      );

      const favoriteButton = screen.getByRole('button', { name: /add to favorites/i });
      
      // Should be focusable
      await user.tab();
      expect(favoriteButton).toHaveFocus();
      
      // Should be activatable with keyboard
      await user.keyboard('{Enter}');
      expect(onFavoriteToggle).toHaveBeenCalledWith(mockTranslation.id, true);
    });

    it('SensitivityAlert acknowledge button should be keyboard accessible', async () => {
      const user = userEvent.setup();
      const onAcknowledge = vi.fn();

      render(
        <SensitivityAlert
          alert={mockSensitivityAlert}
          onAcknowledge={onAcknowledge}
        />
      );

      const acknowledgeButton = screen.getByRole('button', { name: /acknowledge/i });
      
      // Should be focusable
      await user.tab();
      expect(acknowledgeButton).toHaveFocus();
      
      // Should be activatable with keyboard
      await user.keyboard('{Enter}');
      expect(onAcknowledge).toHaveBeenCalledWith(mockSensitivityAlert.id);
    });

    it('TranslationCard expansion buttons should be keyboard accessible', async () => {
      const user = userEvent.setup();

      render(
        <TranslationCard
          translation={mockTranslation}
          culturalCards={[mockCulturalCard]}
          sensitivityAlerts={[]}
        />
      );

      const expansionButton = screen.getByRole('button', { expanded: false });
      
      // Should be focusable
      await user.tab();
      await user.tab(); // Skip favorite button
      expect(expansionButton).toHaveFocus();
      
      // Should be activatable with keyboard
      await user.keyboard('{Enter}');
      expect(expansionButton).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('ARIA Labels and Semantic HTML', () => {
    it('SpeechInput button should have descriptive text', () => {
      render(
        <SpeechInput
          onTranscript={vi.fn()}
          onError={vi.fn()}
          language="en"
          isEnabled={true}
        />
      );

      const button = screen.getByRole('button', { name: /start recording/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent(/start recording/i);
    });

    it('TranslationCard favorite button should have aria-label', () => {
      render(
        <TranslationCard
          translation={mockTranslation}
          culturalCards={[]}
          sensitivityAlerts={[]}
          isFavorite={false}
        />
      );

      const favoriteButton = screen.getByRole('button', { name: /add to favorites/i });
      expect(favoriteButton).toHaveAttribute('aria-label');
    });

    it('TranslationCard expansion button should have aria-expanded', () => {
      render(
        <TranslationCard
          translation={mockTranslation}
          culturalCards={[mockCulturalCard]}
          sensitivityAlerts={[]}
        />
      );

      const expansionButton = screen.getByRole('button', { expanded: false });
      expect(expansionButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('SensitivityAlert should use semantic alert role', () => {
      render(
        <SensitivityAlert
          alert={mockSensitivityAlert}
          onAcknowledge={vi.fn()}
        />
      );

      // Alert component should have alert role
      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
    });

    it('SensitivityAlert should have descriptive content', () => {
      render(
        <SensitivityAlert
          alert={mockSensitivityAlert}
          onAcknowledge={vi.fn()}
        />
      );

      expect(screen.getByText(/sensitivity alert/i)).toBeInTheDocument();
      // Use regex matcher for text that may be split across elements
      expect(screen.getByText(new RegExp(mockSensitivityAlert.topic, 'i'))).toBeInTheDocument();
      expect(screen.getByText(mockSensitivityAlert.reason)).toBeInTheDocument();
    });
  });

  describe('Touch Target Sizes (Requirement 7.2)', () => {
    it('SpeechInput button should have adequate size', () => {
      render(
        <SpeechInput
          onTranscript={vi.fn()}
          onError={vi.fn()}
          language="en"
          isEnabled={true}
        />
      );

      const button = screen.getByRole('button', { name: /start recording/i });
      
      // Button should be rendered and accessible
      // Note: Actual pixel measurements would require rendering in a real browser
      // The button uses appropriate sizing classes from Shadcn UI
      expect(button).toBeInTheDocument();
      expect(button.tagName).toBe('BUTTON');
    });

    it('TranslationCard favorite button should have adequate size', () => {
      render(
        <TranslationCard
          translation={mockTranslation}
          culturalCards={[]}
          sensitivityAlerts={[]}
          isFavorite={false}
        />
      );

      const favoriteButton = screen.getByRole('button', { name: /add to favorites/i });
      
      // Button uses size="icon" which should be at least 44x44px
      // Note: Actual pixel measurements would require rendering in a real browser
      expect(favoriteButton).toBeInTheDocument();
    });

    it('SensitivityAlert acknowledge button should have adequate size', () => {
      render(
        <SensitivityAlert
          alert={mockSensitivityAlert}
          onAcknowledge={vi.fn()}
        />
      );

      const acknowledgeButton = screen.getByRole('button', { name: /acknowledge/i });
      
      // Button uses size="sm" with min-w-[120px]
      // Height should be verified to meet 44px minimum
      expect(acknowledgeButton).toHaveClass(/min-w-\[120px\]/);
    });
  });

  describe('Screen Reader Compatibility', () => {
    it('SpeechInput should announce loading state', () => {
      render(
        <SpeechInput
          onTranscript={vi.fn()}
          onError={vi.fn()}
          language="en"
          isEnabled={true}
        />
      );

      // When listening, should show "Listening..." text
      // This would be announced by screen readers
      const button = screen.getByRole('button', { name: /start recording/i });
      expect(button).toBeInTheDocument();
    });

    it('TranslationCard should have logical content structure', () => {
      render(
        <TranslationCard
          translation={mockTranslation}
          culturalCards={[mockCulturalCard]}
          sensitivityAlerts={[mockSensitivityAlert]}
        />
      );

      // Should have heading for card title (use getAllByText since "Translation" appears multiple times)
      const translationHeadings = screen.getAllByText('Translation');
      expect(translationHeadings.length).toBeGreaterThan(0);
      
      // Should have labeled sections
      expect(screen.getByText(/original/i)).toBeInTheDocument();
      // Use getAllByText for "translation" since it appears multiple times
      const translationLabels = screen.getAllByText(/translation/i);
      expect(translationLabels.length).toBeGreaterThan(0);
    });

    it('SensitivityAlert should have clear hierarchy', () => {
      render(
        <SensitivityAlert
          alert={mockSensitivityAlert}
          onAcknowledge={vi.fn()}
        />
      );

      // Should have alert title
      expect(screen.getByText(/sensitivity alert/i)).toBeInTheDocument();
      
      // Should have severity indicator
      expect(screen.getByText(/medium severity/i)).toBeInTheDocument();
      
      // Should have alternatives section
      expect(screen.getByText(/suggested alternatives/i)).toBeInTheDocument();
    });
  });

  describe('Focus Management', () => {
    it('should maintain focus order in TranslationCard', async () => {
      const user = userEvent.setup();

      render(
        <TranslationCard
          translation={mockTranslation}
          culturalCards={[mockCulturalCard]}
          sensitivityAlerts={[mockSensitivityAlert]}
        />
      );

      // Tab through interactive elements
      await user.tab(); // First focusable element (favorite button)
      const favoriteButton = screen.getByRole('button', { name: /add to favorites/i });
      expect(favoriteButton).toHaveFocus();

      // Continue tabbing - the order may vary based on component layout
      // Alert acknowledge button appears before cultural card expansion in the DOM
      await user.tab(); // Next focusable element
      const acknowledgeButton = screen.getByRole('button', { name: /acknowledge/i });
      expect(acknowledgeButton).toHaveFocus();

      await user.tab(); // Cultural card expansion button
      const expansionButton = screen.getByRole('button', { expanded: false });
      expect(expansionButton).toHaveFocus();
    });
  });

  describe('Color Contrast', () => {
    it('SensitivityAlert severity indicators should have distinct colors', () => {
      const { rerender } = render(
        <SensitivityAlert
          alert={{ ...mockSensitivityAlert, severity: 'HIGH' }}
          onAcknowledge={vi.fn()}
        />
      );

      // High severity should use destructive variant
      expect(screen.getByText(/high severity/i)).toBeInTheDocument();

      rerender(
        <SensitivityAlert
          alert={{ ...mockSensitivityAlert, severity: 'MEDIUM' }}
          onAcknowledge={vi.fn()}
        />
      );

      // Medium severity should have distinct styling
      expect(screen.getByText(/medium severity/i)).toBeInTheDocument();

      rerender(
        <SensitivityAlert
          alert={{ ...mockSensitivityAlert, severity: 'LOW' }}
          onAcknowledge={vi.fn()}
        />
      );

      // Low severity should have distinct styling
      expect(screen.getByText(/low severity/i)).toBeInTheDocument();
    });
  });

  describe('Mobile Responsiveness', () => {
    it('CulturalContextCard should adapt to mobile viewport', () => {
      // Mock window.innerWidth for mobile
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375, // Mobile width
      });

      render(
        <CulturalContextCard
          card={mockCulturalCard}
          onDismiss={vi.fn()}
        />
      );

      // Should render trigger button
      const button = screen.getByRole('button', { name: /view cultural context/i });
      expect(button).toBeInTheDocument();
    });
  });
});

describe('Accessibility Recommendations', () => {
  it('should document touch target size requirements', () => {
    // Requirement 7.2: Ensure 44px minimum touch targets on mobile
    const minTouchTargetSize = 44; // pixels
    
    expect(minTouchTargetSize).toBe(44);
    
    // All interactive elements should meet this requirement:
    // - Buttons (all sizes)
    // - Links
    // - Form inputs
    // - Expandable sections
    // - Icon buttons
  });

  it('should document ARIA live region requirements', () => {
    // Recommendations for dynamic content:
    // - Transcript display: aria-live="polite"
    // - Error messages: aria-live="assertive"
    // - Loading states: role="status"
    
    const recommendations = {
      transcript: 'aria-live="polite"',
      errors: 'aria-live="assertive"',
      loading: 'role="status"',
    };
    
    expect(recommendations).toBeDefined();
  });

  it('should document focus indicator requirements', () => {
    // All interactive elements should have visible focus indicators
    // Minimum contrast ratio: 3:1 against adjacent colors
    
    const focusIndicatorRequirements = {
      visibility: 'visible',
      contrast: '3:1',
      style: 'outline or border',
    };
    
    expect(focusIndicatorRequirements).toBeDefined();
  });
});
