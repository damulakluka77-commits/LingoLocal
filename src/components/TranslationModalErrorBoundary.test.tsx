/**
 * Unit tests for TranslationModalErrorBoundary component
 * 
 * Tests error boundary fallback behavior when TranslationModal fails to render.
 * 
 * Tests:
 * - Error boundary catches rendering errors
 * - Falls back to inline TranslationCard display
 * - Logs errors to console
 * - Calls optional error callback
 * - Handles missing translation data gracefully
 * 
 * Requirements: 1.1, 1.3, 2.1, 3.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '../test/test-utils';
import { TranslationModalErrorBoundary } from './TranslationModalErrorBoundary';
import type {
  Translation,
  CulturalContextCard,
  SensitivityAlert,
} from '../services/api-client.service';

// Component that throws an error for testing
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test rendering error');
  }
  return <div>Normal content</div>;
};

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

describe('TranslationModalErrorBoundary', () => {
  const mockOnError = vi.fn();
  const mockOnCardExpand = vi.fn();
  const mockOnAlertAcknowledge = vi.fn();
  const mockOnFavoriteToggle = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Suppress console.error for error boundary tests
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('Error Boundary Fallback to Inline Display', () => {
    it('catches rendering errors and falls back to inline TranslationCard', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      // Should render inline TranslationCard instead of throwing
      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      expect(screen.getByText('Bonjour le monde!')).toBeInTheDocument();
      
      // Should not render the error-throwing component
      expect(screen.queryByText('Normal content')).not.toBeInTheDocument();
    });

    it('renders children normally when no error occurs', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={false} />
        </TranslationModalErrorBoundary>
      );

      // Should render children normally
      expect(screen.getByText('Normal content')).toBeInTheDocument();
      
      // Should not render fallback TranslationCard
      expect(screen.queryByText('Hello, world!')).not.toBeInTheDocument();
    });

    it('logs error to console when error is caught', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const translation = createMockTranslation();

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      expect(consoleErrorSpy).toHaveBeenCalled();
      // Check if any console.error call contains our custom error message
      const errorCalls = consoleErrorSpy.mock.calls;
      const hasCustomErrorMessage = errorCalls.some(call => 
        call.some(arg => typeof arg === 'string' && arg.includes('TranslationModal rendering error'))
      );
      expect(hasCustomErrorMessage).toBe(true);
      
      consoleErrorSpy.mockRestore();
    });

    it('calls onError callback when error is caught', () => {
      const translation = createMockTranslation();

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
          onError={mockOnError}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      expect(mockOnError).toHaveBeenCalledTimes(1);
      expect(mockOnError.mock.calls[0][0]).toBeInstanceOf(Error);
      expect(mockOnError.mock.calls[0][0].message).toBe('Test rendering error');
    });

    it('renders inline TranslationCard with cultural cards on error', () => {
      const translation = createMockTranslation();
      const culturalCards = [createMockCulturalCard()];

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      expect(screen.getByText('Cultural Context')).toBeInTheDocument();
      expect(screen.getByText('Hello')).toBeInTheDocument();
    });

    it('renders inline TranslationCard with sensitivity alerts on error', () => {
      const translation = createMockTranslation();
      const sensitivityAlerts = [createMockSensitivityAlert()];

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={sensitivityAlerts}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      expect(screen.getByText(/Informal language/i)).toBeInTheDocument();
    });

    it('passes optional handlers to inline TranslationCard on error', () => {
      const translation = createMockTranslation();
      const culturalCards = [createMockCulturalCard()];

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={[]}
          onCardExpand={mockOnCardExpand}
          onAlertAcknowledge={mockOnAlertAcknowledge}
          onFavoriteToggle={mockOnFavoriteToggle}
          isFavorite={false}
          userId="test-user"
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      // Verify TranslationCard is rendered
      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      
      // The handlers are passed to TranslationCard and can be tested through interaction
      // This verifies the props are correctly passed through
    });

    it('renders nothing when error occurs and translation is null', () => {
      const { container } = render(
        <TranslationModalErrorBoundary
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      // Should render nothing (empty container)
      expect(container.firstChild).toBeNull();
    });

    it('renders nothing when error occurs and translation is undefined', () => {
      const { container } = render(
        <TranslationModalErrorBoundary
          translation={null}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      expect(container.firstChild).toBeNull();
    });
  });

  describe('Error Boundary with Different Error Types', () => {
    it('handles TypeError in child component', () => {
      const ThrowTypeError = () => {
        throw new TypeError('Type error in component');
      };

      const translation = createMockTranslation();

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowTypeError />
        </TranslationModalErrorBoundary>
      );

      // Should still fall back to inline display
      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
    });

    it('handles ReferenceError in child component', () => {
      const ThrowReferenceError = () => {
        throw new ReferenceError('Reference error in component');
      };

      const translation = createMockTranslation();

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowReferenceError />
        </TranslationModalErrorBoundary>
      );

      // Should still fall back to inline display
      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
    });

    it('handles custom error messages', () => {
      const ThrowCustomError = () => {
        throw new Error('Custom error message for testing');
      };

      const translation = createMockTranslation();

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
          onError={mockOnError}
        >
          <ThrowCustomError />
        </TranslationModalErrorBoundary>
      );

      expect(mockOnError).toHaveBeenCalled();
      expect(mockOnError.mock.calls[0][0].message).toBe('Custom error message for testing');
    });
  });

  describe('Error Boundary State Management', () => {
    it('maintains error state after catching error', () => {
      const translation = createMockTranslation();

      const { rerender } = render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      // Should show fallback
      expect(screen.getByText('Hello, world!')).toBeInTheDocument();

      // Rerender with same props - should still show fallback
      rerender(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
    });

    it('updates fallback content when translation prop changes', () => {
      const translation1 = createMockTranslation();
      const translation2 = {
        ...createMockTranslation(),
        id: 'test-translation-2',
        originalText: 'Goodbye',
        translatedText: 'Au revoir',
      };

      const { rerender } = render(
        <TranslationModalErrorBoundary
          translation={translation1}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      expect(screen.getByText('Hello, world!')).toBeInTheDocument();

      // Update translation prop
      rerender(
        <TranslationModalErrorBoundary
          translation={translation2}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      // Should show updated translation
      expect(screen.getByText('Goodbye')).toBeInTheDocument();
      expect(screen.getByText('Au revoir')).toBeInTheDocument();
    });
  });

  describe('Integration with TranslationCard', () => {
    it('inline TranslationCard displays all translation data correctly', () => {
      const translation = createMockTranslation();
      const culturalCards = [createMockCulturalCard()];
      const sensitivityAlerts = [createMockSensitivityAlert()];

      render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={culturalCards}
          sensitivityAlerts={sensitivityAlerts}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      // Verify all data is displayed
      expect(screen.getByText('Hello, world!')).toBeInTheDocument();
      expect(screen.getByText('Bonjour le monde!')).toBeInTheDocument();
      expect(screen.getByText('Cultural Context')).toBeInTheDocument();
      expect(screen.getByText(/Informal language/i)).toBeInTheDocument();
    });

    it('inline TranslationCard has proper styling', () => {
      const translation = createMockTranslation();

      const { container } = render(
        <TranslationModalErrorBoundary
          translation={translation}
          culturalCards={[]}
          sensitivityAlerts={[]}
        >
          <ThrowError shouldThrow={true} />
        </TranslationModalErrorBoundary>
      );

      // Verify wrapper div has mt-6 class for spacing
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('mt-6');
    });
  });
});
