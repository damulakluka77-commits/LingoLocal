import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { ChatLayout } from './ChatLayout';

// Mock useBreakpoint hook
const mockBreakpoint = {
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  isWide: false,
  breakpoint: 'desktop' as const,
  width: 1024,
};

vi.mock('../../hooks/useBreakpoint', () => ({
  useBreakpoint: vi.fn(() => mockBreakpoint),
}));

describe('ChatLayout', () => {
  const renderChatLayout = () => {
    return render(
      <BrowserRouter>
        <ChatLayout />
      </BrowserRouter>
    );
  };

  it('renders two-column layout structure', () => {
    renderChatLayout();
    
    // Verify sidebar is present
    const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
    expect(sidebar).toBeInTheDocument();
    
    // Verify main chat area is present
    const mainArea = screen.getByRole('main', { name: /main chat area/i });
    expect(mainArea).toBeInTheDocument();
  });

  it('applies correct color palette', () => {
    const { container } = renderChatLayout();
    
    // Verify primary background color (#1b1f3b)
    const layoutRoot = container.firstChild as HTMLElement;
    expect(layoutRoot).toHaveStyle({ backgroundColor: '#1b1f3b' });
    
    // Verify sidebar background color (#2b2d54)
    const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
    expect(sidebar).toHaveStyle({ backgroundColor: '#2b2d54' });
    
    // Verify border color (#4c4f94)
    expect(sidebar).toHaveStyle({ borderRight: '1px solid #4c4f94' });
  });

  it('has fixed sidebar width on desktop', () => {
    renderChatLayout();
    
    const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
    
    // Verify sidebar has fixed width (280px is within 260-300px range)
    expect(sidebar).toHaveClass('w-[280px]');
  });

  it('has flexible main chat area', () => {
    renderChatLayout();
    
    const mainArea = screen.getByRole('main', { name: /main chat area/i });
    
    // Verify main area uses flex-1 for flexible width
    expect(mainArea).toHaveClass('flex-1');
  });

  describe('Mobile responsive behavior', () => {
    beforeEach(() => {
      // Set mobile breakpoint
      mockBreakpoint.isMobile = true;
      mockBreakpoint.isDesktop = false;
      mockBreakpoint.breakpoint = 'mobile';
      mockBreakpoint.width = 375;
    });

    afterEach(() => {
      // Reset to desktop
      mockBreakpoint.isMobile = false;
      mockBreakpoint.isDesktop = true;
      mockBreakpoint.breakpoint = 'desktop';
      mockBreakpoint.width = 1024;
    });

    it('collapses sidebar on mobile by default', () => {
      renderChatLayout();
      
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      
      // Sidebar should have w-0 class when collapsed on mobile
      expect(sidebar).toHaveClass('w-0');
      expect(sidebar).toHaveClass('overflow-hidden');
    });

    it('shows hamburger menu button on mobile', () => {
      renderChatLayout();
      
      const hamburgerButton = screen.getByLabelText('Open sidebar');
      expect(hamburgerButton).toBeInTheDocument();
    });

    it('hamburger button meets minimum touch target size (44x44px)', () => {
      renderChatLayout();
      
      const hamburgerButton = screen.getByLabelText('Open sidebar');
      
      // Check minimum touch target size
      expect(hamburgerButton).toHaveStyle({ minHeight: '44px', minWidth: '44px' });
    });

    it('toggles sidebar when hamburger button is clicked', async () => {
      const user = userEvent.setup();
      renderChatLayout();
      
      const hamburgerButton = screen.getByLabelText('Open sidebar');
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      
      // Initially collapsed
      expect(sidebar).toHaveClass('w-0');
      expect(hamburgerButton).toHaveAttribute('aria-expanded', 'false');
      
      // Click to expand
      await user.click(hamburgerButton);
      
      // Should be expanded
      expect(sidebar).toHaveClass('w-[280px]');
      expect(hamburgerButton).toHaveAttribute('aria-expanded', 'true');
      expect(hamburgerButton).toHaveAttribute('aria-label', 'Close sidebar');
      
      // Click to collapse
      await user.click(hamburgerButton);
      
      // Should be collapsed again
      expect(sidebar).toHaveClass('w-0');
      expect(hamburgerButton).toHaveAttribute('aria-expanded', 'false');
      expect(hamburgerButton).toHaveAttribute('aria-label', 'Open sidebar');
    });

    it('hides sidebar content when collapsed on mobile', () => {
      renderChatLayout();
      
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      
      // Sidebar should be hidden
      expect(sidebar).toHaveAttribute('aria-hidden', 'true');
    });

    it('removes sidebar border when collapsed on mobile', () => {
      renderChatLayout();
      
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      
      // Border should be removed when collapsed
      expect(sidebar).toHaveStyle({ borderRight: 'none' });
    });

    it('does not show hamburger button on desktop', () => {
      // Reset to desktop
      mockBreakpoint.isMobile = false;
      mockBreakpoint.isDesktop = true;
      mockBreakpoint.breakpoint = 'desktop';
      mockBreakpoint.width = 1024;
      
      renderChatLayout();
      
      // Hamburger button should not be present
      expect(screen.queryByLabelText('Open sidebar')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Close sidebar')).not.toBeInTheDocument();
    });

    it('shows sidebar by default on desktop', () => {
      // Reset to desktop
      mockBreakpoint.isMobile = false;
      mockBreakpoint.isDesktop = true;
      mockBreakpoint.breakpoint = 'desktop';
      mockBreakpoint.width = 1024;
      
      renderChatLayout();
      
      const sidebar = screen.getByRole('complementary', { name: /sidebar/i });
      
      // Sidebar should be visible with fixed width
      expect(sidebar).toHaveClass('w-[280px]');
      expect(sidebar).not.toHaveClass('w-0');
      expect(sidebar).not.toHaveAttribute('aria-hidden', 'true');
    });
  });
});
