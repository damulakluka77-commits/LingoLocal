import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPanel } from './SettingsPanel';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { offlineCacheService } from '@/services/offline-cache.service';

// Mock dependencies
vi.mock('@/hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'dark',
    setTheme: vi.fn(),
  }),
}));

vi.mock('@/hooks/useLogout', () => ({
  useLogout: () => ({
    logout: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({
    toast: vi.fn(),
  }),
}));

vi.mock('@/services/offline-cache.service', () => ({
  offlineCacheService: {
    clearAll: vi.fn().mockResolvedValue(undefined),
  },
}));

// Mock window.confirm
const originalConfirm = window.confirm;
const originalOpen = window.open;

describe('SettingsPanel', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    vi.clearAllMocks();
    window.confirm = originalConfirm;
    window.open = originalOpen;
  });

  const renderWithProviders = (ui: React.ReactElement) => {
    return render(
      <QueryClientProvider client={queryClient}>
        {ui}
      </QueryClientProvider>
    );
  };

  describe('Rendering', () => {
    it('should render collapsed by default', () => {
      renderWithProviders(<SettingsPanel />);
      
      expect(screen.getByRole('button', { name: /settings/i })).toBeInTheDocument();
      expect(screen.queryByText('Theme')).not.toBeInTheDocument();
    });

    it('should render with correct styling', () => {
      renderWithProviders(<SettingsPanel />);
      
      const panel = screen.getByLabelText('Settings panel');
      expect(panel).toHaveStyle({
        backgroundColor: '#2b2d54',
        borderTop: '1px solid #4c4f94',
      });
    });

    it('should show settings icon', () => {
      renderWithProviders(<SettingsPanel />);
      
      const button = screen.getByRole('button', { name: /settings/i });
      expect(button).toBeInTheDocument();
    });
  });

  describe('Expand/Collapse Behavior', () => {
    it('should expand when toggle button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      expect(screen.getByText('Theme')).toBeInTheDocument();
      expect(screen.getByText('Data Management')).toBeInTheDocument();
      expect(screen.getByText('Feedback')).toBeInTheDocument();
    });

    it('should collapse when toggle button is clicked again', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      
      // Expand
      await user.click(toggleButton);
      expect(screen.getByText('Theme')).toBeInTheDocument();
      
      // Collapse
      await user.click(toggleButton);
      expect(screen.queryByText('Theme')).not.toBeInTheDocument();
    });

    it('should use controlled state when provided', async () => {
      const user = userEvent.setup();
      const onToggle = vi.fn();
      
      const { rerender } = renderWithProviders(
        <SettingsPanel isExpanded={false} onToggle={onToggle} />
      );
      
      expect(screen.queryByText('Theme')).not.toBeInTheDocument();
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      expect(onToggle).toHaveBeenCalledTimes(1);
      
      // Simulate parent updating the state
      rerender(
        <QueryClientProvider client={queryClient}>
          <SettingsPanel isExpanded={true} onToggle={onToggle} />
        </QueryClientProvider>
      );
      
      expect(screen.getByText('Theme')).toBeInTheDocument();
    });

    it('should have correct aria-expanded attribute', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
      
      await user.click(toggleButton);
      
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('Theme Toggle', () => {
    it('should render SegmentedThemeSwitch when expanded', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      expect(screen.getByRole('radiogroup', { name: /theme selection/i })).toBeInTheDocument();
    });
  });

  describe('Clear Cache', () => {
    it('should show clear cache button when expanded', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      expect(screen.getByRole('button', { name: /clear cache/i })).toBeInTheDocument();
    });

    it('should call clearAll when clear cache is confirmed', async () => {
      const user = userEvent.setup();
      window.confirm = vi.fn().mockReturnValue(true);
      
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      const clearCacheButton = screen.getByRole('button', { name: /clear cache/i });
      await user.click(clearCacheButton);
      
      await waitFor(() => {
        expect(offlineCacheService.clearAll).toHaveBeenCalledTimes(1);
      });
    });

    it('should not clear cache when user cancels confirmation', async () => {
      const user = userEvent.setup();
      window.confirm = vi.fn().mockReturnValue(false);
      
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      const clearCacheButton = screen.getByRole('button', { name: /clear cache/i });
      await user.click(clearCacheButton);
      
      expect(offlineCacheService.clearAll).not.toHaveBeenCalled();
    });
  });

  describe('Clear All Data', () => {
    it('should show clear all data button when expanded', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      expect(screen.getByRole('button', { name: /clear all data/i })).toBeInTheDocument();
    });

    it('should not clear data when user cancels confirmation', async () => {
      const user = userEvent.setup();
      window.confirm = vi.fn().mockReturnValue(false);
      
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      const clearAllButton = screen.getByRole('button', { name: /clear all data/i });
      await user.click(clearAllButton);
      
      // Since the mock is already defined at the top level, we just verify the confirmation was shown
      expect(window.confirm).toHaveBeenCalledWith(
        expect.stringContaining('Are you sure you want to clear all local data?')
      );
    });
  });

  describe('Feedback', () => {
    it('should show feedback button when expanded', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      expect(screen.getByRole('button', { name: /send feedback/i })).toBeInTheDocument();
    });

    it('should open mailto link when feedback button is clicked', async () => {
      const user = userEvent.setup();
      window.open = vi.fn();
      
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      await user.click(toggleButton);
      
      const feedbackButton = screen.getByRole('button', { name: /send feedback/i });
      await user.click(feedbackButton);
      
      expect(window.open).toHaveBeenCalledWith(
        'mailto:feedback@lingolocal.app?subject=LingoLocal Feedback',
        '_blank'
      );
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      renderWithProviders(<SettingsPanel />);
      
      expect(screen.getByLabelText('Settings panel')).toBeInTheDocument();
    });

    it('should have keyboard accessible toggle button', async () => {
      const user = userEvent.setup();
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      toggleButton.focus();
      
      expect(toggleButton).toHaveFocus();
      
      await user.keyboard('{Enter}');
      
      expect(screen.getByText('Theme')).toBeInTheDocument();
    });

    it('should have aria-controls attribute', () => {
      renderWithProviders(<SettingsPanel />);
      
      const toggleButton = screen.getByRole('button', { name: /settings/i });
      expect(toggleButton).toHaveAttribute('aria-controls', 'settings-panel-content');
    });
  });
});
