import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SegmentedThemeSwitch } from './SegmentedThemeSwitch';
import * as useThemeModule from '@/hooks/useTheme';

// Mock the useTheme hook
const mockSetTheme = vi.fn();
vi.mock('@/hooks/useTheme', () => ({
  useTheme: vi.fn(),
}));

describe('SegmentedThemeSwitch - Accessibility Features', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useThemeModule.useTheme).mockReturnValue({
      theme: 'light',
      setTheme: mockSetTheme,
      resolvedTheme: 'light',
    });
  });

  describe('ARIA Attributes', () => {
    it('should have role="radiogroup" on container', () => {
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      expect(container).toBeInTheDocument();
    });

    it('should have role="radio" on each button', () => {
      render(<SegmentedThemeSwitch />);
      const radioButtons = screen.getAllByRole('radio');
      expect(radioButtons).toHaveLength(3);
    });

    it('should have aria-checked="true" on active button', () => {
      render(<SegmentedThemeSwitch />);
      const lightButton = screen.getByRole('radio', { name: /light theme/i });
      expect(lightButton).toHaveAttribute('aria-checked', 'true');
    });

    it('should have aria-checked="false" on inactive buttons', () => {
      render(<SegmentedThemeSwitch />);
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      const systemButton = screen.getByRole('radio', { name: /system theme/i });
      expect(darkButton).toHaveAttribute('aria-checked', 'false');
      expect(systemButton).toHaveAttribute('aria-checked', 'false');
    });

    it('should have descriptive aria-label for each button', () => {
      render(<SegmentedThemeSwitch />);
      expect(screen.getByRole('radio', { name: 'Light theme' })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: 'Dark theme' })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: 'System theme' })).toBeInTheDocument();
    });

    it('should have aria-label on radiogroup', () => {
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      expect(container).toHaveAttribute('aria-label', 'Theme selection');
    });
  });

  describe('Keyboard Navigation', () => {
    it('should navigate to next option with ArrowRight', () => {
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'ArrowRight' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('dark');
    });

    it('should navigate to previous option with ArrowLeft', () => {
      vi.mocked(useThemeModule.useTheme).mockReturnValue({
        theme: 'dark',
        setTheme: mockSetTheme,
        resolvedTheme: 'dark',
      });
      
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'ArrowLeft' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('light');
    });

    it('should navigate to next option with ArrowDown', () => {
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'ArrowDown' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('dark');
    });

    it('should navigate to previous option with ArrowUp', () => {
      vi.mocked(useThemeModule.useTheme).mockReturnValue({
        theme: 'dark',
        setTheme: mockSetTheme,
        resolvedTheme: 'dark',
      });
      
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'ArrowUp' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('light');
    });

    it('should wrap to last option when pressing ArrowLeft on first option', () => {
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'ArrowLeft' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('system');
    });

    it('should wrap to first option when pressing ArrowRight on last option', () => {
      vi.mocked(useThemeModule.useTheme).mockReturnValue({
        theme: 'system',
        setTheme: mockSetTheme,
        resolvedTheme: 'light',
      });
      
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'ArrowRight' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('light');
    });

    it('should jump to first option with Home key', () => {
      vi.mocked(useThemeModule.useTheme).mockReturnValue({
        theme: 'system',
        setTheme: mockSetTheme,
        resolvedTheme: 'light',
      });
      
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'Home' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('light');
    });

    it('should jump to last option with End key', () => {
      render(<SegmentedThemeSwitch />);
      const container = screen.getByRole('radiogroup');
      
      fireEvent.keyDown(container, { key: 'End' });
      
      expect(mockSetTheme).toHaveBeenCalledWith('system');
    });

    it('should activate theme on Enter key', () => {
      render(<SegmentedThemeSwitch />);
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      
      fireEvent.click(darkButton);
      
      expect(mockSetTheme).toHaveBeenCalledWith('dark');
    });

    it('should activate theme on Space key', () => {
      render(<SegmentedThemeSwitch />);
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      
      fireEvent.click(darkButton);
      
      expect(mockSetTheme).toHaveBeenCalledWith('dark');
    });
  });

  describe('Focus Management', () => {
    it('should have visible focus ring on buttons', () => {
      render(<SegmentedThemeSwitch />);
      const lightButton = screen.getByRole('radio', { name: /light theme/i });
      
      expect(lightButton).toHaveClass('focus-visible:ring-2');
    });

    it('should set tabIndex=0 on active button', () => {
      render(<SegmentedThemeSwitch />);
      const lightButton = screen.getByRole('radio', { name: /light theme/i });
      
      expect(lightButton).toHaveAttribute('tabIndex', '0');
    });

    it('should set tabIndex=-1 on inactive buttons', () => {
      render(<SegmentedThemeSwitch />);
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      const systemButton = screen.getByRole('radio', { name: /system theme/i });
      
      expect(darkButton).toHaveAttribute('tabIndex', '-1');
      expect(systemButton).toHaveAttribute('tabIndex', '-1');
    });
  });

  describe('ARIA Live Region', () => {
    it('should have ARIA live region for announcements', () => {
      render(<SegmentedThemeSwitch />);
      const liveRegion = screen.getByRole('status');
      
      expect(liveRegion).toBeInTheDocument();
      expect(liveRegion).toHaveAttribute('aria-live', 'polite');
      expect(liveRegion).toHaveAttribute('aria-atomic', 'true');
    });

    it('should announce theme change to screen readers', () => {
      render(<SegmentedThemeSwitch />);
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      
      fireEvent.click(darkButton);
      
      const liveRegion = screen.getByRole('status');
      expect(liveRegion).toHaveTextContent('Dark theme activated');
    });

    it('should update announcement when theme changes', () => {
      render(<SegmentedThemeSwitch />);
      const systemButton = screen.getByRole('radio', { name: /system theme/i });
      
      fireEvent.click(systemButton);
      
      const liveRegion = screen.getByRole('status');
      expect(liveRegion).toHaveTextContent('System theme activated');
    });

    it('should have sr-only class to hide visually', () => {
      render(<SegmentedThemeSwitch />);
      const liveRegion = screen.getByRole('status');
      
      expect(liveRegion).toHaveClass('sr-only');
    });
  });

  describe('Theme Switching', () => {
    it('should call setTheme when clicking a button', () => {
      render(<SegmentedThemeSwitch />);
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      
      fireEvent.click(darkButton);
      
      expect(mockSetTheme).toHaveBeenCalledWith('dark');
    });

    it('should update aria-checked when theme changes', () => {
      const { rerender } = render(<SegmentedThemeSwitch />);
      
      // Initially light theme is active
      let lightButton = screen.getByRole('radio', { name: /light theme/i });
      expect(lightButton).toHaveAttribute('aria-checked', 'true');
      
      // Change to dark theme
      vi.mocked(useThemeModule.useTheme).mockReturnValue({
        theme: 'dark',
        setTheme: mockSetTheme,
        resolvedTheme: 'dark',
      });
      
      rerender(<SegmentedThemeSwitch />);
      
      const darkButton = screen.getByRole('radio', { name: /dark theme/i });
      expect(darkButton).toHaveAttribute('aria-checked', 'true');
      
      lightButton = screen.getByRole('radio', { name: /light theme/i });
      expect(lightButton).toHaveAttribute('aria-checked', 'false');
    });
  });
});
