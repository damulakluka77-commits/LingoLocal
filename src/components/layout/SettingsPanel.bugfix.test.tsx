/**
 * Bug Condition Exploration Test for Settings Buttons Not Working
 * 
 * **Validates: Requirements 2.1, 2.2, 2.3**
 * 
 * This test encodes the EXPECTED behavior - it will FAIL on unfixed code
 * (with incorrect import from "radix-ui") and PASS after the fix is applied.
 * 
 * The test verifies that AlertDialogAction onClick handlers execute correctly
 * when the "Continue" button is clicked in confirmation dialogs.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPanel } from './SettingsPanel';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { offlineCacheService } from '@/services/offline-cache.service';

// Mock dependencies
vi.mock('@/hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'dark',
    setTheme: vi.fn(),
  }),
}));

const mockLogout = vi.fn().mockResolvedValue(undefined);
vi.mock('@/hooks/useLogout', () => ({
  useLogout: () => ({
    logout: mockLogout,
  }),
}));

vi.mock('@/services/offline-cache.service', () => ({
  offlineCacheService: {
    clearAll: vi.fn().mockResolvedValue(undefined),
  },
}));

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
  Toaster: () => null,
}));

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

describe('Bug Condition Exploration: AlertDialogAction onClick Handlers', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const renderWithProviders = (ui: React.ReactElement) => {
    return render(
      <BrowserRouter>
        <QueryClientProvider client={queryClient}>
          {ui}
        </QueryClientProvider>
      </BrowserRouter>
    );
  };

  /**
   * Property 1: Bug Condition - AlertDialogAction onClick Handlers Execute
   * 
   * **Validates: Requirements 2.1, 2.2, 2.3**
   * 
   * This test verifies that when a user clicks the "Continue" button
   * (AlertDialogAction) in a confirmation dialog, the onClick handler
   * is properly executed.
   * 
   * **EXPECTED OUTCOME ON UNFIXED CODE**: FAIL
   * - The onClick handler will NOT be invoked due to incorrect import
   * - This failure confirms the bug exists
   * 
   * **EXPECTED OUTCOME AFTER FIX**: PASS
   * - The onClick handler will be invoked correctly
   * - This confirms the bug is fixed
   */
  describe('Property 1: AlertDialogAction onClick handlers execute when Continue is clicked', () => {
    it('should invoke handleClearCache when Continue is clicked in clear cache dialog', async () => {
      const user = userEvent.setup();
      
      // Render the component
      renderWithProviders(<SettingsPanel isExpanded={true} />);
      
      // Wait for component to be ready
      await waitFor(() => {
        expect(screen.getByText('Data Management')).toBeInTheDocument();
      });
      
      // Click the "Clear cache" button to open the dialog
      const clearCacheButton = screen.getByRole('button', { name: /clear cached translations/i });
      await user.click(clearCacheButton);
      
      // Wait for dialog to open
      await waitFor(() => {
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      });
      
      // Verify dialog content
      expect(screen.getByText(/are you absolutely sure/i)).toBeInTheDocument();
      expect(screen.getByText(/clear cached translations and cultural context/i)).toBeInTheDocument();
      
      // Click the "Continue" button (AlertDialogAction)
      const continueButton = screen.getByRole('button', { name: /continue/i });
      await user.click(continueButton);
      
      // **CRITICAL ASSERTION**: Verify that handleClearCache was invoked
      // This will FAIL on unfixed code because the onClick handler won't fire
      await waitFor(() => {
        expect(offlineCacheService.clearAll).toHaveBeenCalledTimes(1);
      }, { timeout: 3000 });
      
      // Verify query client was cleared
      expect(queryClient.getQueryCache().getAll().length).toBe(0);
    });

    it('should invoke handleClearAllData when Continue is clicked in clear data dialog', async () => {
      const user = userEvent.setup();
      
      // Render the component
      renderWithProviders(<SettingsPanel isExpanded={true} />);
      
      // Wait for component to be ready
      await waitFor(() => {
        expect(screen.getByText('Data Management')).toBeInTheDocument();
      });
      
      // Click the "Clear data" button to open the dialog
      const clearDataButton = screen.getByRole('button', { name: /delete chat translations/i });
      await user.click(clearDataButton);
      
      // Wait for dialog to open
      await waitFor(() => {
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      });
      
      // Verify dialog content
      expect(screen.getByText(/are you absolutely sure/i)).toBeInTheDocument();
      expect(screen.getByText(/clear all local data/i)).toBeInTheDocument();
      
      // Click the "Continue" button (AlertDialogAction)
      const continueButton = screen.getByRole('button', { name: /continue/i });
      await user.click(continueButton);
      
      // **CRITICAL ASSERTION**: Verify that handleClearAllData was invoked
      // This will FAIL on unfixed code because the onClick handler won't fire
      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1);
      }, { timeout: 3000 });
    });

    it('should display success toast after clear cache action completes', async () => {
      const user = userEvent.setup();
      const { toast } = await import('sonner');
      
      // Render the component
      renderWithProviders(<SettingsPanel isExpanded={true} />);
      
      // Wait for component to be ready
      await waitFor(() => {
        expect(screen.getByText('Data Management')).toBeInTheDocument();
      });
      
      // Click the "Clear cache" button to open the dialog
      const clearCacheButton = screen.getByRole('button', { name: /clear cached translations/i });
      await user.click(clearCacheButton);
      
      // Wait for dialog to open
      await waitFor(() => {
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      });
      
      // Click the "Continue" button
      const continueButton = screen.getByRole('button', { name: /continue/i });
      await user.click(continueButton);
      
      // **CRITICAL ASSERTION**: Verify that success toast is displayed
      // This will FAIL on unfixed code because the onClick handler won't fire
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          'Cache cleared.',
          expect.objectContaining({
            description: 'Local cache has been cleared successfully.',
          })
        );
      }, { timeout: 3000 });
    });

    it('should display success toast after clear data action completes', async () => {
      const user = userEvent.setup();
      const { toast } = await import('sonner');
      
      // Render the component
      renderWithProviders(<SettingsPanel isExpanded={true} />);
      
      // Wait for component to be ready
      await waitFor(() => {
        expect(screen.getByText('Data Management')).toBeInTheDocument();
      });
      
      // Click the "Clear data" button to open the dialog
      const clearDataButton = screen.getByRole('button', { name: /delete chat translations/i });
      await user.click(clearDataButton);
      
      // Wait for dialog to open
      await waitFor(() => {
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      });
      
      // Click the "Continue" button
      const continueButton = screen.getByRole('button', { name: /continue/i });
      await user.click(continueButton);
      
      // **CRITICAL ASSERTION**: Verify that success toast is displayed
      // This will FAIL on unfixed code because the onClick handler won't fire
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          'Logged out and data cleared.',
          expect.objectContaining({
            description: 'You have been logged out and all local data has been cleared.',
          })
        );
      }, { timeout: 3000 });
    });
  });
});
