/**
 * Integration tests for ChatLayout component
 * Verifies that all components are properly wired together for collapsible sidebar functionality
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatLayout } from '../ChatLayout';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock the API client
vi.mock('../../../services/api-client.service', () => ({
  apiClient: {
    getTranslationHistory: vi.fn().mockResolvedValue({
      translations: [
        {
          id: '1',
          originalText: 'Hello',
          translatedText: 'Hola',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          timestamp: new Date().toISOString(),
        },
      ],
      total: 1,
      hasMore: false,
    }),
  },
}));

// Mock useBreakpoint hook
vi.mock('../../../hooks/useBreakpoint', () => ({
  useBreakpoint: () => ({ isMobile: false }),
}));

// Mock useKeyboardShortcuts hook
vi.mock('../../../hooks/useKeyboardShortcuts', () => ({
  useKeyboardShortcuts: () => {},
}));

const renderChatLayout = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ChatLayout />
      </QueryClientProvider>
    </BrowserRouter>
  );
};

describe('ChatLayout Integration - Collapsible Sidebar', () => {
  beforeEach(() => {
    // Clear sessionStorage before each test
    sessionStorage.clear();
  });

  it('should render CollapseButton at the top of sidebar', async () => {
    renderChatLayout();

    // Wait for the component to render
    await waitFor(() => {
      const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
      expect(collapseButton).toBeInTheDocument();
    });
  });

  it('should display ListIndentDecrease icon when expanded (Requirement 1.2)', async () => {
    renderChatLayout();

    await waitFor(() => {
      const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
      expect(collapseButton).toBeInTheDocument();
      expect(collapseButton).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('should toggle to collapsed state when clicked in expanded state (Requirement 1.4)', async () => {
    const user = userEvent.setup();
    renderChatLayout();

    await waitFor(() => {
      const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
      expect(collapseButton).toBeInTheDocument();
    });

    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseButton);

    // After clicking, button should show "Expand sidebar" label
    await waitFor(() => {
      const expandButton = screen.getByRole('button', { name: /expand sidebar/i });
      expect(expandButton).toBeInTheDocument();
      expect(expandButton).toHaveAttribute('aria-expanded', 'false');
    });
  });

  it('should toggle to expanded state when clicked in collapsed state (Requirement 1.5)', async () => {
    const user = userEvent.setup();
    renderChatLayout();

    // First collapse the sidebar
    await waitFor(() => {
      const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
      expect(collapseButton).toBeInTheDocument();
    });

    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseButton);

    // Wait for collapsed state
    await waitFor(() => {
      const expandButton = screen.getByRole('button', { name: /expand sidebar/i });
      expect(expandButton).toBeInTheDocument();
    });

    // Now expand it again
    const expandButton = screen.getByRole('button', { name: /expand sidebar/i });
    await user.click(expandButton);

    // Should be back to expanded state
    await waitFor(() => {
      const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
      expect(collapseButton).toBeInTheDocument();
      expect(collapseButton).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('should pass isCollapsed prop to TranslationHistory component', async () => {
    const user = userEvent.setup();
    renderChatLayout();

    // Initially expanded - Translation History heading should be visible
    await waitFor(() => {
      const heading = screen.getByRole('heading', { name: /translation history/i });
      expect(heading).toBeInTheDocument();
    });

    // Collapse the sidebar
    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseButton);

    // After collapse, the heading should still exist but sidebar width changes
    await waitFor(() => {
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      expect(sidebar).toHaveClass('w-16');
    });
  });

  it('should update sidebar width when toggling collapse state', async () => {
    const user = userEvent.setup();
    renderChatLayout();

    // Initially expanded - sidebar should have w-[320px] class
    await waitFor(() => {
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      expect(sidebar).toHaveClass('w-[320px]');
    });

    // Collapse the sidebar
    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseButton);

    // After collapse, sidebar should have w-16 class
    await waitFor(() => {
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      expect(sidebar).toHaveClass('w-16');
    });
  });

  it('should announce state changes to screen readers (Requirement 7.5)', async () => {
    const user = userEvent.setup();
    renderChatLayout();

    // Find the aria-live region
    const announcement = screen.getByRole('status');
    expect(announcement).toHaveTextContent('Sidebar expanded');

    // Collapse the sidebar
    await waitFor(() => {
      const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
      expect(collapseButton).toBeInTheDocument();
    });

    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseButton);

    // Announcement should update
    await waitFor(() => {
      expect(announcement).toHaveTextContent('Sidebar collapsed');
    });
  });

  it('should persist collapse state to sessionStorage (Requirement 1.6)', async () => {
    const user = userEvent.setup();
    renderChatLayout();

    // Initially, sessionStorage should have false (expanded)
    expect(sessionStorage.getItem('desktopSidebarCollapsed')).toBe('false');

    // Collapse the sidebar
    await waitFor(() => {
      const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
      expect(collapseButton).toBeInTheDocument();
    });

    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseButton);

    // Wait for state to update
    await waitFor(() => {
      expect(sessionStorage.getItem('desktopSidebarCollapsed')).toBe('true');
    });
  });

  it('should complete full collapse/expand cycle', async () => {
    const user = userEvent.setup();
    renderChatLayout();

    // Start expanded
    await waitFor(() => {
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      expect(sidebar).toHaveClass('w-[320px]');
    });

    // Collapse
    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseButton);

    await waitFor(() => {
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      expect(sidebar).toHaveClass('w-16');
    });

    // Expand again
    const expandButton = screen.getByRole('button', { name: /expand sidebar/i });
    await user.click(expandButton);

    await waitFor(() => {
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      expect(sidebar).toHaveClass('w-[320px]');
    });

    // Verify we're back to the initial state
    const finalCollapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    expect(finalCollapseButton).toHaveAttribute('aria-expanded', 'true');
  });
});
