/**
 * ErrorDisplay Component Tests
 * 
 * Tests error message handling for different error types:
 * - Network errors
 * - Rate limit errors
 * - Server errors
 * - Generic errors
 * - Retry functionality
 * 
 * Validates Requirement 4.2
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorDisplay } from './ErrorDisplay';

describe('ErrorDisplay', () => {
  describe('Error Message Handling', () => {
    it('displays network error message for network failures', () => {
      const error = new Error('Network request failed');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Unable to connect. Please check your internet connection.')).toBeInTheDocument();
    });

    it('displays network error message for fetch failures', () => {
      const error = new Error('Failed to fetch');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Unable to connect. Please check your internet connection.')).toBeInTheDocument();
    });

    it('displays network error message for connection errors', () => {
      const error = new Error('Connection timeout');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Unable to connect. Please check your internet connection.')).toBeInTheDocument();
    });

    it('displays network error message for offline errors', () => {
      const error = new Error('You are offline');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Unable to connect. Please check your internet connection.')).toBeInTheDocument();
    });

    it('displays rate limit error message for rate limit errors', () => {
      const error = new Error('Rate limit exceeded');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Too many requests. Please wait a moment and try again.')).toBeInTheDocument();
    });

    it('displays rate limit error message for too many requests', () => {
      const error = new Error('Too many requests');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Too many requests. Please wait a moment and try again.')).toBeInTheDocument();
    });

    it('displays rate limit error message for 429 status', () => {
      const error = new Error('HTTP 429 error');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Too many requests. Please wait a moment and try again.')).toBeInTheDocument();
    });

    it('displays server error message for server errors', () => {
      const error = new Error('Internal server error');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Translation service unavailable. Please try again later.')).toBeInTheDocument();
    });

    it('displays server error message for 500 status', () => {
      const error = new Error('HTTP 500 error');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Translation service unavailable. Please try again later.')).toBeInTheDocument();
    });

    it('displays server error message for 503 status', () => {
      const error = new Error('Service unavailable (503)');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Translation service unavailable. Please try again later.')).toBeInTheDocument();
    });

    it('displays server error message for unavailable service', () => {
      const error = new Error('Service unavailable');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Translation service unavailable. Please try again later.')).toBeInTheDocument();
    });

    it('displays original error message for unrecognized errors', () => {
      const error = new Error('Something unexpected happened');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('Something unexpected happened')).toBeInTheDocument();
    });

    it('displays default message when error is null', () => {
      render(<ErrorDisplay error={null} onRetry={vi.fn()} />);
      
      expect(screen.getByText('An error occurred while processing your translation. Please try again.')).toBeInTheDocument();
    });

    it('displays default message when error has no message', () => {
      const error = new Error('');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      expect(screen.getByText('An error occurred while processing your translation. Please try again.')).toBeInTheDocument();
    });
  });

  describe('Retry Functionality', () => {
    it('calls onRetry when retry button is clicked', async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();
      const error = new Error('Network error');
      
      render(<ErrorDisplay error={error} onRetry={onRetry} />);
      
      const retryButton = screen.getByRole('button', { name: /retry translation/i });
      await user.click(retryButton);
      
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('renders retry button with proper accessibility attributes', () => {
      const error = new Error('Network error');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      const retryButton = screen.getByRole('button', { name: /retry translation/i });
      expect(retryButton).toBeInTheDocument();
      expect(retryButton).toHaveAttribute('aria-label', 'Retry translation request');
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA role and live region', () => {
      const error = new Error('Network error');
      const { container } = render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      const alertElement = container.querySelector('[role="alert"]');
      expect(alertElement).toBeInTheDocument();
      expect(alertElement).toHaveAttribute('aria-live', 'assertive');
    });

    it('displays error icon with aria-hidden', () => {
      const error = new Error('Network error');
      render(<ErrorDisplay error={error} onRetry={vi.fn()} />);
      
      // The AlertCircle icon should be aria-hidden
      const iconContainer = screen.getByText('Translation Failed').closest('div')?.parentElement?.querySelector('[aria-hidden="true"]');
      expect(iconContainer).toBeInTheDocument();
    });
  });

  describe('Styling', () => {
    it('applies custom className when provided', () => {
      const error = new Error('Network error');
      const { container } = render(<ErrorDisplay error={error} onRetry={vi.fn()} className="custom-class" />);
      
      const card = container.firstChild;
      expect(card).toHaveClass('custom-class');
    });
  });
});
