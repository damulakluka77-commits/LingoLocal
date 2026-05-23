/**
 * Keyboard Navigation Tests
 * 
 * Tests comprehensive keyboard navigation across the chat interface.
 * Requirements: 5.5
 * 
 * Tests:
 * - All interactive elements are keyboard accessible
 * - Proper tab order (Sidebar → MainChatArea → InputPanel)
 * - Keyboard shortcuts (Ctrl+/, Escape)
 * - Focus management when modals open/close
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatLayout } from './ChatLayout';
import { InputPanel } from './InputPanel';
import { CulturalModal } from '../CulturalModal';
import { ResultPanel } from '../ResultPanel';
import { ChatProvider } from '@/providers/ChatContext';
import { ModalProvider } from '@/providers/ModalContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CulturalContextCard, Translation } from '@/services/api-client.service';

// Mock hooks
vi.mock('@/hooks/useBreakpoint', () => ({
  useBreakpoint: () => ({ isMobile: false }),
}));

vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({
    translation: null,
    culturalCards: [],
    sensitivityAlerts: [],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}));

// Test wrapper with all providers
function TestWrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <ChatProvider>
        <ModalProvider>
          {children}
        </ModalProvider>
      </ChatProvider>
    </QueryClientProvider>
  );
}

describe('Keyboard Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Interactive Elements Accessibility', () => {
    it('should make textarea keyboard accessible', () => {
      render(
        <TestWrapper>
          <InputPanel />
        </TestWrapper>
      );

      const textarea = screen.getByLabelText(/text to translate/i);
      expect(textarea).toBeInTheDocument();
      expect(textarea).not.toHaveAttribute('tabindex', '-1');
    });

    it('should make language selectors keyboard accessible', () => {
      render(
        <TestWrapper>
          <InputPanel />
        </TestWrapper>
      );

      const sourceSelect = screen.getByRole('combobox', { name: /^source language$/i });
      const targetSelect = screen.getByRole('combobox', { name: /^target language$/i });

      expect(sourceSelect).toBeInTheDocument();
      expect(targetSelect).toBeInTheDocument();
      expect(sourceSelect).not.toHaveAttribute('tabindex', '-1');
      expect(targetSelect).not.toHaveAttribute('tabindex', '-1');
    });

    it('should make swap languages button keyboard accessible', () => {
      render(
        <TestWrapper>
          <InputPanel />
        </TestWrapper>
      );

      const swapButton = screen.getByLabelText(/swap source and target languages/i);
      expect(swapButton).toBeInTheDocument();
      expect(swapButton).not.toHaveAttribute('tabindex', '-1');
    });

    it('should make cultural context button keyboard accessible', () => {
      const mockTranslation: Translation = {
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Sannu',
        sourceLanguage: 'en',
        targetLanguage: 'ha',
        detectedLanguage: 'en',
        confidence: 0.95,
        timestamp: Date.now(),
      };

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          title: 'Greeting Context',
          content: 'Sannu is a formal greeting in Hausa',
          category: 'greeting',
          relevanceScore: 0.9,
        },
      ];

      const onCulturalContextClick = vi.fn();

      render(
        <TestWrapper>
          <ResultPanel
            translation={mockTranslation}
            culturalCards={mockCulturalCards}
            onCulturalContextClick={onCulturalContextClick}
          />
        </TestWrapper>
      );

      const culturalButton = screen.getByLabelText(/view cultural context/i);
      expect(culturalButton).toBeInTheDocument();
      expect(culturalButton).not.toHaveAttribute('tabindex', '-1');
    });
  });

  describe('Tab Order', () => {
    it('should allow tabbing through interactive elements in logical order', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <InputPanel />
        </TestWrapper>
      );

      const textarea = screen.getByLabelText(/text to translate/i);
      const speechButton = screen.getByRole('button', { name: /start recording/i });
      const sourceSelect = screen.getByRole('combobox', { name: /^source language$/i });
      const swapButton = screen.getByRole('button', { name: /swap source and target/i });
      const targetSelect = screen.getByRole('combobox', { name: /^target language$/i });

      // Start from textarea
      textarea.focus();
      expect(textarea).toHaveFocus();

      // Tab to speech input button
      await user.tab();
      expect(speechButton).toHaveFocus();

      // Tab to source language select
      await user.tab();
      expect(sourceSelect).toHaveFocus();

      // Tab to swap button
      await user.tab();
      expect(swapButton).toHaveFocus();

      // Tab to target language select
      await user.tab();
      expect(targetSelect).toHaveFocus();
    });

    it('should allow shift+tab to navigate backwards', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <InputPanel />
        </TestWrapper>
      );

      const targetSelect = screen.getByRole('combobox', { name: /^target language$/i });
      const swapButton = screen.getByRole('button', { name: /swap source and target/i });

      // Start from target select
      targetSelect.focus();
      expect(targetSelect).toHaveFocus();

      // Shift+Tab to previous element
      await user.tab({ shift: true });
      expect(swapButton).toHaveFocus();
    });
  });

  describe('Keyboard Shortcuts', () => {
    it('should focus textarea when Ctrl+/ is pressed', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      const textarea = screen.getByLabelText(/text to translate/i);

      // Focus should not be on textarea initially
      expect(textarea).not.toHaveFocus();

      // Press Ctrl+/
      await user.keyboard('{Control>}/{/Control}');

      // Textarea should now have focus
      await waitFor(() => {
        expect(textarea).toHaveFocus();
      });
    });

    it('should focus textarea when Cmd+/ is pressed (Mac)', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      const textarea = screen.getByLabelText(/text to translate/i);

      // Focus should not be on textarea initially
      expect(textarea).not.toHaveFocus();

      // Press Cmd+/ (Meta key on Mac)
      await user.keyboard('{Meta>}/{/Meta}');

      // Textarea should now have focus
      await waitFor(() => {
        expect(textarea).toHaveFocus();
      });
    });
  });

  describe('Modal Focus Management', () => {
    it('should return focus to textarea when modal closes', async () => {
      const user = userEvent.setup();

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          title: 'Test Card',
          content: 'Test content',
          category: 'test',
          relevanceScore: 0.9,
        },
      ];

      const onClose = vi.fn();

      const { rerender } = render(
        <TestWrapper>
          <div>
            <textarea id="translation-input" aria-label="Text to translate" />
            <CulturalModal
              open={true}
              onClose={onClose}
              culturalCards={mockCulturalCards}
            />
          </div>
        </TestWrapper>
      );

      // Modal should be open
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      // Close modal by pressing Escape
      await user.keyboard('{Escape}');

      // Wait for modal to close
      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });

      // Rerender with modal closed
      rerender(
        <TestWrapper>
          <div>
            <textarea id="translation-input" aria-label="Text to translate" />
            <CulturalModal
              open={false}
              onClose={onClose}
              culturalCards={mockCulturalCards}
            />
          </div>
        </TestWrapper>
      );

      // Focus should return to textarea
      await waitFor(() => {
        const textarea = document.getElementById('translation-input');
        expect(textarea).toHaveFocus();
      }, { timeout: 1000 });
    });

    it('should trap focus within modal when open', async () => {
      const user = userEvent.setup();

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          title: 'Test Card',
          content: 'Test content',
          category: 'test',
          relevanceScore: 0.9,
        },
      ];

      render(
        <TestWrapper>
          <CulturalModal
            open={true}
            onClose={vi.fn()}
            culturalCards={mockCulturalCards}
          />
        </TestWrapper>
      );

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();

      // Focus should be trapped within the modal
      // Radix Dialog handles this automatically
      const closeButton = screen.getByLabelText(/close cultural context modal/i);
      expect(closeButton).toBeInTheDocument();

      // Tab should cycle within modal
      closeButton.focus();
      expect(closeButton).toHaveFocus();

      // Tab should stay within modal (Radix handles focus trap)
      await user.tab();
      
      // Focus should still be within the dialog
      const focusedElement = document.activeElement;
      expect(dialog.contains(focusedElement)).toBe(true);
    });
  });

  describe('Focus Indicators', () => {
    it('should show focus ring on textarea when focused', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <InputPanel />
        </TestWrapper>
      );

      const textarea = screen.getByLabelText(/text to translate/i);

      // Focus textarea
      await user.click(textarea);

      // Check for focus-visible class (applied by Tailwind)
      expect(textarea).toHaveClass('focus-visible:ring-2');
      expect(textarea).toHaveClass('focus-visible:ring-[#5c5ea3]');
    });

    it('should show focus ring on buttons when focused', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <InputPanel />
        </TestWrapper>
      );

      const swapButton = screen.getByRole('button', { name: /swap source and target/i });

      // Focus button directly
      swapButton.focus();

      // Button should have focus
      expect(swapButton).toHaveFocus();
      
      // Check for focus-visible classes
      expect(swapButton).toHaveClass('focus-visible:ring-[3px]');
    });

    it('should show focus ring on cultural context button', () => {
      const mockTranslation: Translation = {
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Sannu',
        sourceLanguage: 'en',
        targetLanguage: 'ha',
        detectedLanguage: 'en',
        confidence: 0.95,
        timestamp: Date.now(),
      };

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          title: 'Test',
          content: 'Test',
          category: 'test',
          relevanceScore: 0.9,
        },
      ];

      render(
        <TestWrapper>
          <ResultPanel
            translation={mockTranslation}
            culturalCards={mockCulturalCards}
            onCulturalContextClick={vi.fn()}
          />
        </TestWrapper>
      );

      const culturalButton = screen.getByLabelText(/view cultural context/i);

      // Check for focus-visible classes
      expect(culturalButton).toHaveClass('focus-visible:ring-2');
      expect(culturalButton).toHaveClass('focus-visible:ring-[#5c5ea3]');
    });
  });

  describe('Keyboard Activation', () => {
    it('should activate cultural context button with Enter key', async () => {
      const user = userEvent.setup();
      const onCulturalContextClick = vi.fn();

      const mockTranslation: Translation = {
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Sannu',
        sourceLanguage: 'en',
        targetLanguage: 'ha',
        detectedLanguage: 'en',
        confidence: 0.95,
        timestamp: Date.now(),
      };

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          title: 'Test',
          content: 'Test',
          category: 'test',
          relevanceScore: 0.9,
        },
      ];

      render(
        <TestWrapper>
          <ResultPanel
            translation={mockTranslation}
            culturalCards={mockCulturalCards}
            onCulturalContextClick={onCulturalContextClick}
          />
        </TestWrapper>
      );

      const culturalButton = screen.getByLabelText(/view cultural context/i);

      // Focus and activate with Enter
      culturalButton.focus();
      await user.keyboard('{Enter}');

      expect(onCulturalContextClick).toHaveBeenCalled();
    });

    it('should activate cultural context button with Space key', async () => {
      const user = userEvent.setup();
      const onCulturalContextClick = vi.fn();

      const mockTranslation: Translation = {
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Sannu',
        sourceLanguage: 'en',
        targetLanguage: 'ha',
        detectedLanguage: 'en',
        confidence: 0.95,
        timestamp: Date.now(),
      };

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          title: 'Test',
          content: 'Test',
          category: 'test',
          relevanceScore: 0.9,
        },
      ];

      render(
        <TestWrapper>
          <ResultPanel
            translation={mockTranslation}
            culturalCards={mockCulturalCards}
            onCulturalContextClick={onCulturalContextClick}
          />
        </TestWrapper>
      );

      const culturalButton = screen.getByLabelText(/view cultural context/i);

      // Focus and activate with Space
      culturalButton.focus();
      await user.keyboard(' ');

      expect(onCulturalContextClick).toHaveBeenCalled();
    });
  });
});
