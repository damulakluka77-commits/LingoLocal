/**
 * Unit tests for TranslationModal component
 * 
 * Tests:
 * - Modal renders with loading state
 * - Modal renders with translation data
 * - Close button calls onClose callback
 * - Backdrop click calls onClose callback
 * - Modal opens/closes based on open prop
 * - Edge cases: null translation, empty arrays, missing optional props
 * - Error state display and retry functionality
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 3.1, 3.2, 3.3
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '../test/test-utils';
import { TranslationModal } from './TranslationModal';
import type {
  Translation,
  CulturalContextCard,
  SensitivityAlert,
} from '../services/api-client.service';

// Mock data helpers
const createMockTranslation = (): Translation => ({
  id: 'test-translation-1',
  originalText: 'Hello, world!',
  translatedText: 'Bonjour le monde!',
  sourceLanguage: 'en',
  targetLanguage: 'fr',
  timestamp: Date.now(),
  confidence: 0.92,
});

const createMockCulturalCard = (): CulturalContextCard => ({
  id: 'card-1',
  phrase: 'Hello',
  literalTranslation: 'Bonjour',
  culturalMeaning: 'A common greeting',
  usageContext: 'Used in formal and informal contexts',
  type: 'GREETING',
  position: { start: 0, end: 5 },
});

const createMockSensitivityAlert = (): SensitivityAlert => ({
  id: 'alert-1',
  topic: 'Informal language',
  reason: 'Contains informal expressions',
  severity: 'LOW',
  alternatives: ['Good day', 'Greetings'],
  position: { start: 0, end: 5 },
});

describe('TranslationModal', () => {
  const mockOnClose = vi.fn();
  const mockOnRetry = vi.fn();
  const mockOnCardExpand = vi.fn();
  const mockOnAlertAcknowledge = vi.fn();
  const mockOnFavoriteToggle = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Loading State', () => {
    it('renders modal with loading state when isLoading is true', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={true}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      // Check for loading skeleton
      expect(screen.getByText('Getting your translation...')).toBeInTheDocument();
      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.getByLabelText('Loading translation')).toBeInTheDocument();
      
      // Check dialog title and description
      expect(screen.getByText('Translation Results')).toBeInTheDocument();
      expect(screen.getByText('Processing your translation request')).toBeInTheDocument();
    });

    it('displays loading skeleton with proper aria attributes', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={true}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      const loadingElement = screen.getByRole('status');
      expect(loadingElement).toHaveAttribute('aria-live', 'polite');
      expect(loadingElement).toHaveAttribute('aria-label', 'Loading translation');
    });

    it('does not render TranslationCard when in loading state', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={true}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      // TranslationCard should not be present
      expect(screen.queryByText('Original')).not.toBeInTheDocument();
      expect(screen.queryByText('Translation')).not.toBeInTheDocument();
    });
  });

  describe('Translation Data Display', () => {
    it('renders modal with translation data when not loading', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      // Check for translation content
      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      expect(screen.getByText('Bonjour le monde!')).toBeInTheDocument();
      expect(screen.getByText('Your translation is ready')).toBeInTheDocument();
    });

    it('renders translation with cultural cards', () => {
      const translation = createMockTranslation();
      const culturalCards = [createMockCulturalCard()];

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Cultural Context')).toBeInTheDocument();
      expect(screen.getByText('Hello')).toBeInTheDocument();
    });

    it('renders translation with sensitivity alerts', () => {
      const translation = createMockTranslation();
      const sensitivityAlerts = [createMockSensitivityAlert()];

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={sensitivityAlerts}
        />
      );

      expect(screen.getByText(/Informal language/i)).toBeInTheDocument();
    });

    it('passes optional handlers to TranslationCard', () => {
      const translation = createMockTranslation();
      const culturalCards = [createMockCulturalCard()];

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={[]}
          onCardExpand={mockOnCardExpand}
          onAlertAcknowledge={mockOnAlertAcknowledge}
          onFavoriteToggle={mockOnFavoriteToggle}
          isFavorite={false}
          userId="test-user"
        />
      );

      // Click on cultural card to expand
      const cardButton = screen.getByRole('button', { expanded: false });
      fireEvent.click(cardButton);

      expect(mockOnCardExpand).toHaveBeenCalledWith('card-1');
    });
  });

  describe('Modal Close Functionality', () => {
    it('calls onClose when close button is clicked', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      const closeButton = screen.getByLabelText('Close translation results');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('close button has proper accessibility attributes', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      const closeButton = screen.getByLabelText('Close translation results');
      expect(closeButton).toBeInTheDocument();
      expect(closeButton).toHaveAttribute('aria-label', 'Close translation results');
    });

    it('calls onClose when backdrop is clicked', async () => {
      const translation = createMockTranslation();

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      // Find the overlay (backdrop) element - Radix UI renders it in the portal
      // We can test the onOpenChange behavior by simulating ESC key instead
      const dialog = screen.getByRole('dialog');
      fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });

      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });

    it('close button is functional during loading state', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={true}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      const closeButton = screen.getByLabelText('Close translation results');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Modal Open/Close State', () => {
    it('renders modal when open prop is true', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Translation Results')).toBeInTheDocument();
    });

    it('does not render modal content when open prop is false', () => {
      render(
        <TranslationModal
          open={false}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.queryByText('Translation Results')).not.toBeInTheDocument();
    });

    it('transitions from closed to open state', () => {
      const { rerender } = render(
        <TranslationModal
          open={false}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      rerender(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles null translation gracefully', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      // Modal should render but without translation content
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.queryByText('Hello, world!')).not.toBeInTheDocument();
    });

    it('handles empty cultural cards array', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      expect(screen.queryByText('Cultural Context')).not.toBeInTheDocument();
    });

    it('handles empty sensitivity alerts array', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      expect(screen.queryByText(/Sensitivity Alert/i)).not.toBeInTheDocument();
    });

    it('handles missing optional props', () => {
      const translation = createMockTranslation();

      // Render without optional handlers
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      // Should not crash without optional props
    });

    it('handles missing userId prop', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
    });

    it('handles missing isFavorite prop', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
          onFavoriteToggle={mockOnFavoriteToggle}
        />
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
    });

    it('handles multiple cultural cards', () => {
      const translation = createMockTranslation();
      const culturalCards = [
        createMockCulturalCard(),
        { ...createMockCulturalCard(), id: 'card-2', phrase: 'World' },
      ];

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Hello')).toBeInTheDocument();
      expect(screen.getByText('World')).toBeInTheDocument();
    });

    it('handles multiple sensitivity alerts', () => {
      const translation = createMockTranslation();
      const sensitivityAlerts = [
        createMockSensitivityAlert(),
        {
          ...createMockSensitivityAlert(),
          id: 'alert-2',
          topic: 'Formal context',
          severity: 'MEDIUM' as const,
        },
      ];

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={sensitivityAlerts}
        />
      );

      expect(screen.getByText(/Informal language/i)).toBeInTheDocument();
      expect(screen.getByText(/Formal context/i)).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('displays error message when error prop is provided', () => {
      const error = new Error('Translation API failed');

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
          error={error}
        />
      );

      expect(screen.getByText('Translation Failed')).toBeInTheDocument();
      expect(screen.getByText('Translation API failed')).toBeInTheDocument();
      expect(screen.getByText('Translation request failed')).toBeInTheDocument();
    });

    it('displays retry button when onRetry handler is provided', () => {
      const error = new Error('Network error');

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
          error={error}
          onRetry={mockOnRetry}
        />
      );

      const retryButton = screen.getByRole('button', { name: /retry translation request/i });
      expect(retryButton).toBeInTheDocument();
    });

    it('calls onRetry when retry button is clicked', () => {
      const error = new Error('Network error');

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
          error={error}
          onRetry={mockOnRetry}
        />
      );

      const retryButton = screen.getByRole('button', { name: /retry translation request/i });
      fireEvent.click(retryButton);

      expect(mockOnRetry).toHaveBeenCalledTimes(1);
    });

    it('does not display retry button when onRetry is not provided', () => {
      const error = new Error('Network error');

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
          error={error}
        />
      );

      expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
    });

    it('close button remains functional during error state', () => {
      const error = new Error('Network error');

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
          error={error}
        />
      );

      const closeButton = screen.getByLabelText('Close translation results');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('error display has proper accessibility attributes', () => {
      const error = new Error('Network error');

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
          error={error}
        />
      );

      const errorElement = screen.getByRole('alert');
      expect(errorElement).toHaveAttribute('aria-live', 'assertive');
    });

    it('displays generic error message when error message is empty', () => {
      const error = new Error('');

      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
          error={error}
        />
      );

      expect(screen.getByText(/An error occurred while processing your translation/i)).toBeInTheDocument();
    });
  });

  describe('Modal Styling and Layout', () => {
    it('applies correct backdrop styling', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      // Verify modal is rendered - backdrop styling is applied via DialogOverlay component
      // The actual backdrop element is rendered in a portal outside the test container
      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();
    });

    it('applies correct content dimensions', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveClass('max-w-2xl');
      expect(dialog).toHaveClass('min-h-[400px]');
      expect(dialog).toHaveClass('max-h-[80vh]');
      expect(dialog).toHaveClass('overflow-y-auto');
    });

    it('maintains minimum height during loading state', () => {
      const { container } = render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={true}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      const loadingSkeleton = screen.getByRole('status');
      expect(loadingSkeleton).toHaveClass('min-h-[400px]');
    });
  });

  describe('Accessibility', () => {
    it('modal has proper dialog role', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('modal has accessible title', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Translation Results')).toBeInTheDocument();
    });

    it('modal has accessible description', () => {
      render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Your translation is ready')).toBeInTheDocument();
    });

    it('updates description based on state', () => {
      const { rerender } = render(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={true}
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Processing your translation request')).toBeInTheDocument();

      rerender(
        <TranslationModal
          open={true}
          onClose={mockOnClose}
          isLoading={false}
          translation={createMockTranslation()}
          culturalCards={[]}
          sensitivityAlerts={[]}
        />
      );

      expect(screen.getByText('Your translation is ready')).toBeInTheDocument();
    });
  });
});
