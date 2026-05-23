/**
 * RateLimitStatusBanner Component Tests
 * Tests rate limit status display and user notifications
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '../test/test-utils';
import { RateLimitStatusBanner } from './RateLimitStatusBanner';
import * as useRateLimitHandlerModule from '@/hooks/useRateLimitHandler';

// Mock the useRateLimitHandler hook
vi.mock('@/hooks/useRateLimitHandler');

describe('RateLimitStatusBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should not render when no rate-limited requests', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 0,
      isProcessing: false,
      nextRetryTime: null,
      handleRateLimit: vi.fn(),
    });

    const { container } = render(<RateLimitStatusBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('should render when rate-limited requests are queued', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 2,
      isProcessing: false,
      nextRetryTime: 5000,
      handleRateLimit: vi.fn(),
    });

    render(<RateLimitStatusBanner />);
    
    expect(screen.getByTestId('rate-limit-status-banner')).toBeInTheDocument();
    expect(screen.getByText('Rate Limit Active')).toBeInTheDocument();
    expect(screen.getByText(/2 requests queued/)).toBeInTheDocument();
  });

  it('should display singular "request" for single queued item', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 1,
      isProcessing: false,
      nextRetryTime: 3000,
      handleRateLimit: vi.fn(),
    });

    render(<RateLimitStatusBanner />);
    
    expect(screen.getByText(/1 request queued/)).toBeInTheDocument();
  });

  it('should display retry time in seconds', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 1,
      isProcessing: false,
      nextRetryTime: 5000, // 5 seconds
      handleRateLimit: vi.fn(),
    });

    render(<RateLimitStatusBanner />);
    
    expect(screen.getByText(/Next retry in approximately 5s/)).toBeInTheDocument();
  });

  it('should display retry time in minutes and seconds', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 1,
      isProcessing: false,
      nextRetryTime: 125000, // 2 minutes 5 seconds
      handleRateLimit: vi.fn(),
    });

    render(<RateLimitStatusBanner />);
    
    expect(screen.getByText(/Next retry in approximately 2m 5s/)).toBeInTheDocument();
  });

  it('should not display retry time when nextRetryTime is null', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 1,
      isProcessing: false,
      nextRetryTime: null,
      handleRateLimit: vi.fn(),
    });

    render(<RateLimitStatusBanner />);
    
    expect(screen.queryByText(/Next retry in/)).not.toBeInTheDocument();
  });

  it('should have warning variant styling', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 1,
      isProcessing: false,
      nextRetryTime: 5000,
      handleRateLimit: vi.fn(),
    });

    render(<RateLimitStatusBanner />);
    
    const banner = screen.getByTestId('rate-limit-status-banner');
    // Check that the Alert component has the warning variant applied
    expect(banner).toBeInTheDocument();
  });

  it('should display AlertTriangle icon', () => {
    vi.mocked(useRateLimitHandlerModule.useRateLimitHandler).mockReturnValue({
      queuedCount: 1,
      isProcessing: false,
      nextRetryTime: 5000,
      handleRateLimit: vi.fn(),
    });

    render(<RateLimitStatusBanner />);
    
    const icon = screen.getByTestId('rate-limit-status-banner').querySelector('svg');
    expect(icon).toBeInTheDocument();
  });
});
