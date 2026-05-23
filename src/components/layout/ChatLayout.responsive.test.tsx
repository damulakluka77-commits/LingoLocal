/**
 * Responsive Behavior Tests for ChatLayout
 * 
 * Tests cover:
 * - Desktop view (≥768px) collapse functionality
 * - Mobile view (<768px) maintains existing toggle behavior
 * - Window resize transitions between mobile and desktop
 * 
 * Validates Requirements: 6.1, 6.2, 6.3
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { render } from '../../test/test-utils';
import { ChatLayout } from './ChatLayout';
import * as useBreakpointModule from '../../hooks/useBreakpoint';

// Mock the API client to prevent actual API calls
vi.mock('../../services/api-client.service', () => ({
  apiClient: {
    getTranslationHistory: vi.fn().mockResolvedValue({
      translations: [],
      count: 0,
    }),
  },
}));

// Helper to create a wrapper with Router and QueryClient
const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

// Helper to mock breakpoint hook for different viewport sizes
const mockBreakpoint = (width: number) => {
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024 && width < 1536;
  const isWide = width >= 1536;
  
  let breakpoint: 'mobile' | 'tablet' | 'desktop' | 'wide';
  if (isWide) breakpoint = 'wide';
  else if (isDesktop) breakpoint = 'desktop';
  else if (isTablet) breakpoint = 'tablet';
  else breakpoint = 'mobile';

  vi.spyOn(useBreakpointModule, 'useBreakpoint').mockReturnValue({
    breakpoint,
    isMobile,
    isTablet,
    isDesktop,
    isWide,
    width,
  });
};

describe('ChatLayout - Responsive Behavior', () => {
  beforeEach(() => {
    // Clear sessionStorage before each test
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Desktop View (≥768px) - Collapse Functionality', () => {
    beforeEach(() => {
      // Mock desktop width
      mockBreakpoint(1024);
    });

    it('should render collapse button in desktop view', async () => {
      renderWithRouter(<ChatLayout />);

      // Wait for component to render
      await waitFor(() => {
        const collapseButton = screen.getByLabelText(/collapse sidebar|expand sidebar/i);
        expect(collapseButton).toBeInTheDocument();
      });
    });

    it('should toggle sidebar width when collapse button is clicked', async () => {
      renderWithRouter(<ChatLayout />);

      // Wait for sidebar to render
      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );

      // Initially expanded (320px width)
      expect(sidebar).toHaveClass('w-[320px]');

      // Click collapse button
      const collapseButton = screen.getByLabelText(/collapse sidebar/i);
      fireEvent.click(collapseButton);

      // Should be collapsed (w-16 = 64px)
      await waitFor(() => {
        expect(sidebar).toHaveClass('w-16');
      });

      // Click expand button
      const expandButton = screen.getByLabelText(/expand sidebar/i);
      fireEvent.click(expandButton);

      // Should be expanded again
      await waitFor(() => {
        expect(sidebar).toHaveClass('w-[320px]');
      });
    });

    it('should persist collapse state to sessionStorage', async () => {
      renderWithRouter(<ChatLayout />);

      // Wait for collapse button
      const collapseButton = await waitFor(() => 
        screen.getByLabelText(/collapse sidebar/i)
      );

      // Click collapse button
      fireEvent.click(collapseButton);

      // Check sessionStorage
      await waitFor(() => {
        const stored = sessionStorage.getItem('desktopSidebarCollapsed');
        expect(stored).toBe('true');
      });

      // Click expand button
      const expandButton = screen.getByLabelText(/expand sidebar/i);
      fireEvent.click(expandButton);

      // Check sessionStorage updated
      await waitFor(() => {
        const stored = sessionStorage.getItem('desktopSidebarCollapsed');
        expect(stored).toBe('false');
      });
    });

    it('should restore collapse state from sessionStorage on mount', async () => {
      // Set collapsed state in sessionStorage
      sessionStorage.setItem('desktopSidebarCollapsed', 'true');

      renderWithRouter(<ChatLayout />);

      // Sidebar should be collapsed on mount
      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );
      expect(sidebar).toHaveClass('w-16');

      // Collapse button should show "Expand" label
      const expandButton = screen.getByLabelText(/expand sidebar/i);
      expect(expandButton).toBeInTheDocument();
    });

    it('should show full sidebar content when expanded', async () => {
      renderWithRouter(<ChatLayout />);

      // Wait for sidebar content
      await waitFor(() => {
        // Should show "Translation History" text
        expect(screen.getByText(/translation history/i)).toBeInTheDocument();
        // Should show "Settings" text
        expect(screen.getByText(/settings/i)).toBeInTheDocument();
      });
    });

    it('should hide text labels when collapsed', async () => {
      renderWithRouter(<ChatLayout />);

      // Wait for collapse button
      const collapseButton = await waitFor(() => 
        screen.getByLabelText(/collapse sidebar/i)
      );

      // Click collapse button
      fireEvent.click(collapseButton);

      // Text labels should be hidden
      await waitFor(() => {
        // "Translation History" heading should not be visible (but empty state message might be)
        expect(screen.queryByRole('heading', { name: /translation history/i })).not.toBeInTheDocument();
        // "Settings" text should not be visible
        expect(screen.queryByText(/^settings$/i)).not.toBeInTheDocument();
      });
    });

    it('should maintain smooth transition animation', async () => {
      renderWithRouter(<ChatLayout />);

      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );

      // Check transition classes are applied
      expect(sidebar).toHaveClass('transition-all');
      expect(sidebar).toHaveClass('duration-300');
      expect(sidebar).toHaveClass('ease-in-out');
    });
  });

  describe('Mobile View (<768px) - Existing Toggle Behavior', () => {
    beforeEach(() => {
      // Mock mobile width
      mockBreakpoint(375);
    });

    it('should render mobile toggle button in mobile view', async () => {
      renderWithRouter(<ChatLayout />);

      // Wait for mobile toggle button
      await waitFor(() => {
        const mobileToggle = screen.getByLabelText(/open sidebar|close sidebar/i);
        expect(mobileToggle).toBeInTheDocument();
      });
    });

    it('should toggle sidebar visibility with mobile toggle button', async () => {
      renderWithRouter(<ChatLayout />);

      // Query sidebar without role (since it has aria-hidden in mobile)
      const sidebar = document.querySelector('aside[aria-label="Sidebar"]');
      expect(sidebar).toBeInTheDocument();

      // Initially collapsed in mobile (w-0)
      expect(sidebar).toHaveClass('w-0');

      // Click mobile toggle to open
      const mobileToggle = screen.getByLabelText(/open sidebar/i);
      fireEvent.click(mobileToggle);

      // Should be visible (w-[320px])
      await waitFor(() => {
        expect(sidebar).toHaveClass('w-[320px]');
      });

      // Click mobile toggle to close
      const closeToggle = screen.getByLabelText(/close sidebar/i);
      fireEvent.click(closeToggle);

      // Should be hidden again (w-0)
      await waitFor(() => {
        expect(sidebar).toHaveClass('w-0');
      });
    });

    it('should not affect mobile behavior when desktop collapse state exists', async () => {
      // Set desktop collapsed state in sessionStorage
      sessionStorage.setItem('desktopSidebarCollapsed', 'true');

      renderWithRouter(<ChatLayout />);

      // Query sidebar without role (since it has aria-hidden in mobile)
      const sidebar = document.querySelector('aside[aria-label="Sidebar"]');
      expect(sidebar).toBeInTheDocument();

      // Mobile should still use w-0 (not w-16 from desktop collapse)
      expect(sidebar).toHaveClass('w-0');
      expect(sidebar).not.toHaveClass('w-16');
    });

    it('should hide sidebar content when mobile sidebar is collapsed', async () => {
      renderWithRouter(<ChatLayout />);

      // Query sidebar without role (since it has aria-hidden in mobile)
      const sidebar = document.querySelector('aside[aria-label="Sidebar"]');
      expect(sidebar).toBeInTheDocument();

      // Sidebar should be collapsed (w-0)
      expect(sidebar).toHaveClass('w-0');

      // Sidebar should have aria-hidden
      expect(sidebar).toHaveAttribute('aria-hidden', 'true');
    });

    it('should show sidebar content when mobile sidebar is expanded', async () => {
      renderWithRouter(<ChatLayout />);

      // Click mobile toggle to open
      const mobileToggle = await waitFor(() => 
        screen.getByLabelText(/open sidebar/i)
      );
      fireEvent.click(mobileToggle);

      // Wait for sidebar content
      await waitFor(() => {
        expect(screen.getByText(/translation history/i)).toBeInTheDocument();
        expect(screen.getByText(/settings/i)).toBeInTheDocument();
      });
    });
  });

  describe('Window Resize - Mobile/Desktop Transitions', () => {
    it('should render correctly in desktop view initially', async () => {
      // Mock desktop view
      mockBreakpoint(1024);
      renderWithRouter(<ChatLayout />);

      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );

      // Initially expanded in desktop
      expect(sidebar).toHaveClass('w-[320px]');
      
      // Desktop collapse button should be present
      const collapseButton = screen.getByLabelText(/collapse sidebar/i);
      expect(collapseButton).toBeInTheDocument();
    });

    it('should render correctly in mobile view initially', async () => {
      // Mock mobile view
      mockBreakpoint(375);
      renderWithRouter(<ChatLayout />);

      // Query sidebar without role (since it has aria-hidden in mobile)
      const sidebar = document.querySelector('aside[aria-label="Sidebar"]');
      expect(sidebar).toBeInTheDocument();

      // Initially collapsed in mobile
      expect(sidebar).toHaveClass('w-0');
      
      // Mobile toggle button should be present
      const mobileToggle = screen.getByLabelText(/open sidebar/i);
      expect(mobileToggle).toBeInTheDocument();
    });

    it('should preserve desktop collapse state in sessionStorage', async () => {
      // Mock desktop view
      mockBreakpoint(1024);
      renderWithRouter(<ChatLayout />);

      // Collapse sidebar in desktop
      const collapseButton = await waitFor(() => 
        screen.getByLabelText(/collapse sidebar/i)
      );
      fireEvent.click(collapseButton);

      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      
      // Verify collapsed
      await waitFor(() => {
        expect(sidebar).toHaveClass('w-16');
      });

      // Verify state persisted to sessionStorage
      const stored = sessionStorage.getItem('desktopSidebarCollapsed');
      expect(stored).toBe('true');
    });

    it('should restore desktop collapse state from sessionStorage', async () => {
      // Set collapsed state in sessionStorage
      sessionStorage.setItem('desktopSidebarCollapsed', 'true');
      
      // Mock desktop view
      mockBreakpoint(1024);
      renderWithRouter(<ChatLayout />);

      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );

      // Should restore collapsed state (w-16)
      expect(sidebar).toHaveClass('w-16');
    });

    it('should maintain independent state for mobile and desktop', async () => {
      // Set desktop collapsed state in sessionStorage
      sessionStorage.setItem('desktopSidebarCollapsed', 'true');
      
      // Mock mobile view
      mockBreakpoint(375);
      renderWithRouter(<ChatLayout />);

      // Query sidebar without role (since it has aria-hidden in mobile)
      const sidebar = document.querySelector('aside[aria-label="Sidebar"]');
      expect(sidebar).toBeInTheDocument();

      // Mobile should use its own state (w-0), not desktop's w-16
      expect(sidebar).toHaveClass('w-0');
      expect(sidebar).not.toHaveClass('w-16');
    });
  });

  describe('Edge Cases', () => {
    it('should handle breakpoint boundary (768px) correctly', async () => {
      // Mock exactly 768px (desktop threshold)
      mockBreakpoint(768);
      renderWithRouter(<ChatLayout />);

      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );

      // At 768px, should be in tablet/desktop mode (not mobile)
      expect(sidebar).toHaveClass('w-[320px]');

      // Collapse button should be present
      await waitFor(() => {
        const collapseButton = screen.getByLabelText(/collapse sidebar/i);
        expect(collapseButton).toBeInTheDocument();
      });
    });

    it('should handle breakpoint boundary minus 1px (767px) correctly', async () => {
      // Mock 767px (just below desktop threshold)
      mockBreakpoint(767);
      renderWithRouter(<ChatLayout />);

      // Query sidebar without role (since it has aria-hidden in mobile)
      const sidebar = document.querySelector('aside[aria-label="Sidebar"]');
      expect(sidebar).toBeInTheDocument();

      // At 767px, should be in mobile mode
      expect(sidebar).toHaveClass('w-0');

      // Mobile toggle button should be present
      await waitFor(() => {
        const mobileToggle = screen.getByLabelText(/open sidebar/i);
        expect(mobileToggle).toBeInTheDocument();
      });
    });

    it('should handle sessionStorage errors gracefully', async () => {
      // Mock sessionStorage to throw error
      const originalGetItem = sessionStorage.getItem;
      sessionStorage.getItem = vi.fn(() => {
        throw new Error('Storage quota exceeded');
      });

      mockBreakpoint(1024);
      renderWithRouter(<ChatLayout />);

      // Should still render with default expanded state
      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );
      expect(sidebar).toHaveClass('w-[320px]');

      // Restore original
      sessionStorage.getItem = originalGetItem;
    });

    it('should handle invalid sessionStorage data gracefully', async () => {
      // Set invalid JSON in sessionStorage
      sessionStorage.setItem('desktopSidebarCollapsed', 'invalid-json');

      mockBreakpoint(1024);
      renderWithRouter(<ChatLayout />);

      // Should render with default expanded state
      const sidebar = await waitFor(() => 
        screen.getByRole('complementary', { name: /sidebar/i })
      );
      expect(sidebar).toHaveClass('w-[320px]');
    });
  });
});
