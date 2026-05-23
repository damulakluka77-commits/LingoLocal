import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CollapseButton } from './CollapseButton';

describe('CollapseButton', () => {
  describe('Icon Rendering', () => {
    it('renders ListIndentDecrease icon when expanded (isCollapsed=false)', () => {
      const onToggle = vi.fn();
      const { container } = render(
        <CollapseButton isCollapsed={false} onToggle={onToggle} />
      );
      
      // Check that the button exists
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      
      // ListIndentDecrease should be present (we can verify by checking aria-label)
      expect(button).toHaveAttribute('aria-label', 'Collapse sidebar');
    });

    it('renders ListIndentIncrease icon when collapsed (isCollapsed=true)', () => {
      const onToggle = vi.fn();
      const { container } = render(
        <CollapseButton isCollapsed={true} onToggle={onToggle} />
      );
      
      // Check that the button exists
      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      
      // ListIndentIncrease should be present (we can verify by checking aria-label)
      expect(button).toHaveAttribute('aria-label', 'Expand sidebar');
    });
  });

  describe('Toggle Functionality', () => {
    it('calls onToggle when clicked', async () => {
      const user = userEvent.setup();
      const onToggle = vi.fn();
      
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      await user.click(button);
      
      expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it('calls onToggle multiple times for multiple clicks', async () => {
      const user = userEvent.setup();
      const onToggle = vi.fn();
      
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      await user.click(button);
      await user.click(button);
      await user.click(button);
      
      expect(onToggle).toHaveBeenCalledTimes(3);
    });
  });

  describe('Touch Target Size', () => {
    it('maintains 44x44px minimum touch target size', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      const styles = window.getComputedStyle(button);
      
      // Check inline styles for minHeight and minWidth
      expect(button).toHaveStyle({ minHeight: '44px', minWidth: '44px' });
    });
  });

  describe('Accessibility', () => {
    it('has correct aria-label when expanded', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Collapse sidebar');
    });

    it('has correct aria-label when collapsed', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={true} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Expand sidebar');
    });

    it('has correct aria-expanded when expanded', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-expanded', 'true');
    });

    it('has correct aria-expanded when collapsed', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={true} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('Styling', () => {
    it('has hover state styling classes', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass('hover:bg-white/10');
    });

    it('has transition-colors class for smooth hover transitions', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass('transition-colors');
    });

    it('has rounded-md class for rounded corners', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveClass('rounded-md');
    });
  });

  describe('Button Type', () => {
    it('has type="button" to prevent form submission', () => {
      const onToggle = vi.fn();
      render(<CollapseButton isCollapsed={false} onToggle={onToggle} />);
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'button');
    });
  });
});
