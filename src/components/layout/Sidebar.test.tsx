import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Sidebar } from './Sidebar';

describe('Sidebar', () => {
  describe('Layout and Styling', () => {
    it('should render with fixed width of 280px when not collapsed', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toBeInTheDocument();
      expect(sidebar).toHaveClass('w-[280px]');
      expect(sidebar).not.toHaveClass('w-0');
    });

    it('should apply correct background color (bg-slate-800)', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('bg-slate-800');
    });

    it('should apply correct border-right color (border-slate-700) when not collapsed', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('border-r', 'border-slate-700');
    });

    it('should have overflow-y auto for scrolling when not collapsed', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('overflow-y-auto');
    });
  });

  describe('Collapse/Expand State', () => {
    it('should collapse to width 0 when isCollapsed is true', () => {
      const { container } = render(
        <Sidebar isCollapsed={true}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('w-0');
      expect(sidebar).not.toHaveClass('w-[280px]');
    });

    it('should hide overflow when collapsed', () => {
      const { container } = render(
        <Sidebar isCollapsed={true}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('overflow-hidden');
      expect(sidebar).not.toHaveClass('overflow-y-auto');
    });

    it('should not render border when collapsed', () => {
      const { container } = render(
        <Sidebar isCollapsed={true}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveStyle({ borderRight: 'none' });
    });

    it('should not render children when collapsed', () => {
      render(
        <Sidebar isCollapsed={true}>
          <div data-testid="sidebar-content">Test Content</div>
        </Sidebar>
      );

      expect(screen.queryByTestId('sidebar-content')).not.toBeInTheDocument();
    });

    it('should render children when not collapsed', () => {
      render(
        <Sidebar isCollapsed={false}>
          <div data-testid="sidebar-content">Test Content</div>
        </Sidebar>
      );

      expect(screen.getByTestId('sidebar-content')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have aria-label for sidebar', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveAttribute('aria-label', 'Sidebar');
    });

    it('should have aria-hidden true when collapsed', () => {
      const { container } = render(
        <Sidebar isCollapsed={true}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveAttribute('aria-hidden', 'true');
    });

    it('should have aria-hidden false when not collapsed', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveAttribute('aria-hidden', 'false');
    });
  });

  describe('Transition Behavior', () => {
    it('should have transition classes for smooth collapse/expand', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('transition-all');
      expect(sidebar).toHaveClass('duration-300');
      expect(sidebar).toHaveClass('ease-in-out');
    });
  });

  describe('Default Props', () => {
    it('should default to not collapsed when isCollapsed prop is omitted', () => {
      const { container } = render(
        <Sidebar>
          <div>Test Content</div>
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('w-[280px]');
      expect(sidebar).not.toHaveClass('w-0');
    });
  });
});
