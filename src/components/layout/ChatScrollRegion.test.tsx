/**
 * ChatScrollRegion Component Tests
 * 
 * Tests for the ChatScrollRegion component including:
 * - Empty state display
 * - Loading skeleton display
 * - Translation rendering as chat bubbles
 * - Auto-scroll behavior
 * - Cultural context button interaction
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatScrollRegion } from './ChatScrollRegion';
import type { Translation } from '../../services/api-client.service';

// Mock translation data
const mockTranslation: Translation = {
  id: 'test-1',
  originalText: 'Hello, how are you?',
  translatedText: 'Sannu, yaya kake?',
  sourceLanguage: 'en',
  targetLanguage: 'ha',
  timestamp: Date.now(),
  confidence: 0.95,
};

const mockTranslation2: Translation = {
  id: 'test-2',
  originalText: 'Good morning',
  translatedText: 'Ẹ káàárọ̀',
  sourceLanguage: 'en',
  targetLanguage: 'yo',
  timestamp: Date.now(),
  confidence: 0.98,
};

describe('ChatScrollRegion', () => {
  describe('Empty State', () => {
    it('should display empty state when no translations and not loading', () => {
      render(
        <ChatScrollRegion
          translations={[]}
          onCulturalContextClick={vi.fn()}
          isLoading={false}
        />
      );

      expect(screen.getByText('Ready to Translate')).toBeInTheDocument();
      expect(screen.getByText(/Enter text or use speech input/)).toBeInTheDocument();
    });

    it('should not display empty state when loading', () => {
      render(
        <ChatScrollRegion
          translations={[]}
          onCulturalContextClick={vi.fn()}
          isLoading={true}
        />
      );

      expect(screen.queryByText('Ready to Translate')).not.toBeInTheDocument();
      expect(screen.getByText('Getting your translation...')).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('should display loading skeleton when isLoading is true', () => {
      render(
        <ChatScrollRegion
          translations={[]}
          onCulturalContextClick={vi.fn()}
          isLoading={true}
        />
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.getByLabelText('Loading translation')).toBeInTheDocument();
      expect(screen.getByText('Getting your translation...')).toBeInTheDocument();
    });

    it('should display loading skeleton alongside existing translations', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
          isLoading={true}
        />
      );

      // Should show existing translation
      expect(screen.getByText('Hello, how are you?')).toBeInTheDocument();
      // Should also show loading skeleton
      expect(screen.getByText('Getting your translation...')).toBeInTheDocument();
    });
  });

  describe('Translation Rendering', () => {
    it('should render a single translation as a chat bubble', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      expect(screen.getByText('Hello, how are you?')).toBeInTheDocument();
      expect(screen.getByText('Sannu, yaya kake?')).toBeInTheDocument();
      expect(screen.getByText(/Original \(en\)/)).toBeInTheDocument();
      expect(screen.getByText(/Translation \(ha\)/)).toBeInTheDocument();
      expect(screen.getByText('Confidence: 95%')).toBeInTheDocument();
    });

    it('should render multiple translations as chat bubbles', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation, mockTranslation2]}
          onCulturalContextClick={vi.fn()}
        />
      );

      // First translation
      expect(screen.getByText('Hello, how are you?')).toBeInTheDocument();
      expect(screen.getByText('Sannu, yaya kake?')).toBeInTheDocument();

      // Second translation
      expect(screen.getByText('Good morning')).toBeInTheDocument();
      expect(screen.getByText('Ẹ káàárọ̀')).toBeInTheDocument();
    });

    it('should display confidence percentage correctly', () => {
      const lowConfidenceTranslation: Translation = {
        ...mockTranslation,
        confidence: 0.67,
      };

      render(
        <ChatScrollRegion
          translations={[lowConfidenceTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      expect(screen.getByText('Confidence: 67%')).toBeInTheDocument();
    });
  });

  describe('Cultural Context Button', () => {
    it('should render cultural context button for each translation', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation, mockTranslation2]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const buttons = screen.getAllByLabelText('View cultural context');
      expect(buttons).toHaveLength(2);
    });

    it('should call onCulturalContextClick with translation id when button is clicked', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={handleClick}
        />
      );

      const button = screen.getByLabelText('View cultural context');
      await user.click(button);

      expect(handleClick).toHaveBeenCalledWith('test-1');
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('should call onCulturalContextClick with correct id for multiple translations', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(
        <ChatScrollRegion
          translations={[mockTranslation, mockTranslation2]}
          onCulturalContextClick={handleClick}
        />
      );

      const buttons = screen.getAllByLabelText('View cultural context');
      
      // Click first button
      await user.click(buttons[0]);
      expect(handleClick).toHaveBeenCalledWith('test-1');

      // Click second button
      await user.click(buttons[1]);
      expect(handleClick).toHaveBeenCalledWith('test-2');

      expect(handleClick).toHaveBeenCalledTimes(2);
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for the scroll region', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const region = screen.getByRole('region', { name: 'Translation history' });
      expect(region).toBeInTheDocument();
      expect(region).toHaveAttribute('aria-live', 'polite');
    });

    it('should have proper ARIA labels for each chat bubble', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const article = screen.getByRole('article');
      expect(article).toHaveAttribute('aria-label', 'Translation from en to ha');
    });

    it('should have proper ARIA labels for loading skeleton', () => {
      render(
        <ChatScrollRegion
          translations={[]}
          onCulturalContextClick={vi.fn()}
          isLoading={true}
        />
      );

      const status = screen.getByRole('status');
      expect(status).toHaveAttribute('aria-live', 'polite');
      expect(status).toHaveAttribute('aria-label', 'Loading translation');
    });
  });

  describe('Styling', () => {
    it('should apply correct background color to chat bubbles', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const article = screen.getByRole('article');
      expect(article).toHaveClass('bg-slate-800');
    });

    it('should apply correct background color to cultural context button', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const button = screen.getByLabelText('View cultural context');
      expect(button).toHaveClass('bg-blue-600');
    });
  });

  describe('Auto-scroll Behavior', () => {
    it('should have overflow-y auto for scrolling', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const region = screen.getByRole('region', { name: 'Translation history' });
      expect(region).toHaveClass('overflow-y-auto');
    });

    it('should have flex-1 for flexible height', () => {
      render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const region = screen.getByRole('region', { name: 'Translation history' });
      expect(region).toHaveClass('flex-1');
    });

    it('should scroll to bottom when new translation is added', async () => {
      const { rerender } = render(
        <ChatScrollRegion
          translations={[mockTranslation]}
          onCulturalContextClick={vi.fn()}
        />
      );

      const region = screen.getByRole('region', { name: 'Translation history' });
      
      // Mock scrollHeight and scrollTop
      Object.defineProperty(region, 'scrollHeight', {
        writable: true,
        value: 1000,
      });
      Object.defineProperty(region, 'scrollTop', {
        writable: true,
        value: 0,
      });

      // Add new translation
      rerender(
        <ChatScrollRegion
          translations={[mockTranslation, mockTranslation2]}
          onCulturalContextClick={vi.fn()}
        />
      );

      // Wait for useEffect to trigger
      await waitFor(() => {
        expect(region.scrollTop).toBe(1000);
      });
    });
  });
});
