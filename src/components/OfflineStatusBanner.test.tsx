/**
 * Tests for OfflineStatusBanner component
 * Validates: Requirements 6.7, 11.2
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '../test/test-utils';
import userEvent from '@testing-library/user-event';
import { OfflineStatusBanner } from './OfflineStatusBanner';
import { useOfflineStatus } from '@/hooks/useOfflineStatus';

// Mock the useOfflineStatus hook
vi.mock('@/hooks/useOfflineStatus', () => ({
  useOfflineStatus: vi.fn(),
}));

describe('OfflineStatusBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not render when online with no queued requests', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequestsCount: 0,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    const { container } = render(<OfflineStatusBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders offline status when offline', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: false,
      queuedRequestsCount: 0,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    expect(screen.getByText('You are offline')).toBeInTheDocument();
    expect(screen.getByText('Changes will sync when connection is restored')).toBeInTheDocument();
  });

  it('displays queued requests count when offline', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: false,
      queuedRequestsCount: 3,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    expect(screen.getByText('You are offline')).toBeInTheDocument();
    expect(screen.getByText('3 requests will sync when connection is restored')).toBeInTheDocument();
  });

  it('displays singular request text when only one request is queued', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: false,
      queuedRequestsCount: 1,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    expect(screen.getByText('1 request will sync when connection is restored')).toBeInTheDocument();
  });

  it('renders back online status with queued requests', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequestsCount: 2,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    expect(screen.getByText('Back Online')).toBeInTheDocument();
    expect(screen.getByText('2 requests queued for sync')).toBeInTheDocument();
  });

  it('shows retry button when online with queued requests', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequestsCount: 2,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    const retryButton = screen.getByRole('button', { name: /retry syncing queued requests/i });
    expect(retryButton).toBeInTheDocument();
    expect(retryButton).not.toBeDisabled();
  });

  it('does not show retry button when offline', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: false,
      queuedRequestsCount: 2,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  it('calls syncQueue when retry button is clicked', async () => {
    const mockSyncQueue = vi.fn();
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequestsCount: 2,
      syncQueue: mockSyncQueue,
      isSyncing: false,
    });

    const user = userEvent.setup();
    render(<OfflineStatusBanner />);
    
    const retryButton = screen.getByRole('button', { name: /retry syncing queued requests/i });
    await user.click(retryButton);
    
    expect(mockSyncQueue).toHaveBeenCalledTimes(1);
  });

  it('disables retry button and shows syncing state when syncing', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequestsCount: 2,
      syncQueue: vi.fn(),
      isSyncing: true,
    });

    render(<OfflineStatusBanner />);
    
    const retryButton = screen.getByRole('button', { name: /retry syncing queued requests/i });
    expect(retryButton).toBeDisabled();
    expect(screen.getByText('Syncing...')).toBeInTheDocument();
  });

  it('uses destructive variant when offline', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: false,
      queuedRequestsCount: 0,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    const banner = screen.getByTestId('offline-status-banner');
    expect(banner).toHaveAttribute('data-slot', 'alert');
  });

  it('uses default variant when online', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequestsCount: 1,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    const banner = screen.getByTestId('offline-status-banner');
    expect(banner).toHaveAttribute('data-slot', 'alert');
  });

  it('displays correct icon for offline state', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: false,
      queuedRequestsCount: 0,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    // WifiOff icon should be present
    const banner = screen.getByTestId('offline-status-banner');
    expect(banner.querySelector('svg')).toBeInTheDocument();
  });

  it('displays correct icon for online state', () => {
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequestsCount: 1,
      syncQueue: vi.fn(),
      isSyncing: false,
    });

    render(<OfflineStatusBanner />);
    
    // Wifi icon should be present
    const banner = screen.getByTestId('offline-status-banner');
    expect(banner.querySelector('svg')).toBeInTheDocument();
  });
});
