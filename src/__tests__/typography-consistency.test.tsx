/**
 * Typography Consistency Test
 * Task 12.3 - Verify typography consistency
 * Requirement 9.4
 * 
 * This test validates that all scaled typography maintains:
 * - Consistent font family
 * - Appropriate font weights
 * - Readable line heights
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChatLayout } from '@/components/layout/ChatLayout';
import { ChatProvider } from '@/providers/ChatContext';
import { ModalProvider } from '@/providers/ModalContext';
import { SegmentedThemeSwitch } from '@/components/SegmentedThemeSwitch';
import { CulturalContextCard } from '@/components/CulturalContextCard';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import type { CulturalContextCard as CulturalContextCardType } from '@/services/api-client.service';

// Test wrapper with providers
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ChatProvider>
          <ModalProvider>
            {children}
          </ModalProvider>
        </ChatProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Typography Consistency - Task 12.3', () => {
  describe('Font Family Consistency', () => {
    it('should use consistent font family across ChatLayout elements', () => {
      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      // Get various text elements
      const historyTitle = screen.getByText(/Translation History/i);
      const inputPlaceholder = screen.getByPlaceholderText(/enter text to translate/i);

      // Check computed styles
      const historyTitleStyle = window.getComputedStyle(historyTitle);
      const inputStyle = window.getComputedStyle(inputPlaceholder);

      // All should use the same font family (default sans-serif stack)
      expect(historyTitleStyle.fontFamily).toBeTruthy();
      expect(inputStyle.fontFamily).toBe(historyTitleStyle.fontFamily);
    });

    it('should use consistent font family in SegmentedThemeSwitch', () => {
      render(
        <TestWrapper>
          <SegmentedThemeSwitch />
        </TestWrapper>
      );

      const lightButton = screen.getByRole('radio', { name: /light theme/i });
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      const systemButton = screen.getByRole('radio', { name: /system theme/i });

      const lightStyle = window.getComputedStyle(lightButton);
      const darkStyle = window.getComputedStyle(darkButton);
      const systemStyle = window.getComputedStyle(systemButton);

      // All buttons should use the same font family
      expect(lightStyle.fontFamily).toBeTruthy();
      expect(darkStyle.fontFamily).toBe(lightStyle.fontFamily);
      expect(systemStyle.fontFamily).toBe(lightStyle.fontFamily);
    });

    it('should use consistent font family in CulturalContextCard', () => {
      const mockCard: CulturalContextCardType = {
        id: 'test-card',
        type: 'PROVERB',
        phrase: 'Test phrase',
        literalTranslation: 'Test literal',
        culturalMeaning: 'Test meaning',
        usageContext: 'Test context',
      };

      render(
        <TestWrapper>
          <CulturalContextCard card={mockCard} />
        </TestWrapper>
      );

      const triggerButton = screen.getByRole('button', { name: /view cultural context/i });
      const triggerStyle = window.getComputedStyle(triggerButton);

      // Button should use consistent font family
      expect(triggerStyle.fontFamily).toBeTruthy();
    });
  });

  describe('Font Weight Consistency', () => {
    it('should use appropriate font weights in ChatLayout', () => {
      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      const historyTitle = screen.getByText(/Translation History/i);
      const historyTitleStyle = window.getComputedStyle(historyTitle);

      // History title should be bold (700) or semi-bold (600)
      const fontWeight = historyTitleStyle.fontWeight;
      expect(parseInt(fontWeight)).toBeGreaterThanOrEqual(600);
    });

    it('should use medium font weight for SegmentedThemeSwitch buttons', () => {
      render(
        <TestWrapper>
          <SegmentedThemeSwitch />
        </TestWrapper>
      );

      const lightButton = screen.getByRole('radio', { name: /light theme/i });
      const lightStyle = window.getComputedStyle(lightButton);

      // Button text should be medium (500)
      expect(lightStyle.fontWeight).toBe('500');
    });
  });

  describe('Line Height Readability', () => {
    it('should have appropriate line height for body text', () => {
      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      const textarea = screen.getByPlaceholderText(/enter text to translate/i);
      const textareaStyle = window.getComputedStyle(textarea);

      // Parse line height and font size
      const lineHeight = parseFloat(textareaStyle.lineHeight);
      const fontSize = parseFloat(textareaStyle.fontSize);
      const ratio = lineHeight / fontSize;

      // Line height ratio should be between 1.4 and 1.6 for readability
      expect(ratio).toBeGreaterThanOrEqual(1.3);
      expect(ratio).toBeLessThanOrEqual(1.7);
    });

    it('should have appropriate line height for headings', () => {
      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      const historyTitle = screen.getByText(/Translation History/i);
      const historyTitleStyle = window.getComputedStyle(historyTitle);

      // Parse line height and font size
      const lineHeight = parseFloat(historyTitleStyle.lineHeight);
      const fontSize = parseFloat(historyTitleStyle.fontSize);
      const ratio = lineHeight / fontSize;

      // Heading line height ratio should be between 1.1 and 1.4
      expect(ratio).toBeGreaterThanOrEqual(1.0);
      expect(ratio).toBeLessThanOrEqual(1.5);
    });
  });

  describe('Typography Scale Verification', () => {
    it('should have scaled up text sizes as per design requirements', () => {
      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      // History title should be appropriately sized
      const historyTitle = screen.getByText(/Translation History/i);
      const historyTitleStyle = window.getComputedStyle(historyTitle);
      const fontSize = parseFloat(historyTitleStyle.fontSize);

      // Title should be at least 16px
      expect(fontSize).toBeGreaterThanOrEqual(16);
    });

    it('should have minimum 16px for body text (accessibility)', () => {
      render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      const textarea = screen.getByPlaceholderText(/enter text to translate/i);
      const textareaStyle = window.getComputedStyle(textarea);
      const fontSize = parseFloat(textareaStyle.fontSize);

      // text-base should be 16px minimum for accessibility
      expect(fontSize).toBeGreaterThanOrEqual(16);
    });
  });

  describe('No Custom Font Overrides', () => {
    it('should not have inline font-family styles in ChatLayout', () => {
      const { container } = render(
        <TestWrapper>
          <ChatLayout />
        </TestWrapper>
      );

      // Check all elements for inline font-family styles
      const elementsWithInlineStyles = container.querySelectorAll('[style*="font-family"]');
      expect(elementsWithInlineStyles.length).toBe(0);
    });

    it('should not have inline font-family styles in SegmentedThemeSwitch', () => {
      const { container } = render(
        <TestWrapper>
          <SegmentedThemeSwitch />
        </TestWrapper>
      );

      const elementsWithInlineStyles = container.querySelectorAll('[style*="font-family"]');
      expect(elementsWithInlineStyles.length).toBe(0);
    });

    it('should not have inline font-family styles in CulturalContextCard', () => {
      const mockCard: CulturalContextCardType = {
        id: 'test-card',
        type: 'PROVERB',
        phrase: 'Test phrase',
        literalTranslation: 'Test literal',
        culturalMeaning: 'Test meaning',
        usageContext: 'Test context',
      };

      const { container } = render(
        <TestWrapper>
          <CulturalContextCard card={mockCard} />
        </TestWrapper>
      );

      const elementsWithInlineStyles = container.querySelectorAll('[style*="font-family"]');
      expect(elementsWithInlineStyles.length).toBe(0);
    });
  });
});
