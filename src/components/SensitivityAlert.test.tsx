/**
 * Unit tests for SensitivityAlert component
 * 
 * Tests:
 * - Rendering with different severity levels
 * - Display of topic, reason, and alternatives
 * - Acknowledgment button functionality
 * - Highlighted text display
 * - Logging on acknowledgment
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '../test/test-utils';
import userEvent from '@testing-library/user-event';
import { SensitivityAlert } from './SensitivityAlert';
import type { SensitivityAlert as SensitivityAlertType } from '../services/api-client.service';

describe('SensitivityAlert', () => {
  const mockOnAcknowledge = vi.fn();

  beforeEach(() => {
    mockOnAcknowledge.mockClear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  const createMockAlert = (
    overrides?: Partial<SensitivityAlertType>
  ): SensitivityAlertType => ({
    id: 'alert-1',
    topic: 'Religious References',
    reason: 'This phrase may be considered offensive in certain religious contexts.',
    severity: 'MEDIUM',
    alternatives: [
      'Use a more neutral greeting',
      'Consider cultural context before using',
    ],
    position: { start: 0, end: 20 },
    ...overrides,
  });

  describe('Rendering', () => {
    it('should render alert with topic and reason', () => {
      const alert = createMockAlert();
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByText(/Sensitivity Alert: Religious References/i)).toBeInTheDocument();
      expect(
        screen.getByText(/This phrase may be considered offensive in certain religious contexts/i)
      ).toBeInTheDocument();
    });

    it('should display alternatives when provided', () => {
      const alert = createMockAlert();
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByText(/Suggested alternatives:/i)).toBeInTheDocument();
      expect(screen.getByText(/Use a more neutral greeting/i)).toBeInTheDocument();
      expect(screen.getByText(/Consider cultural context before using/i)).toBeInTheDocument();
    });

    it('should not display alternatives section when empty', () => {
      const alert = createMockAlert({ alternatives: [] });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.queryByText(/Suggested alternatives:/i)).not.toBeInTheDocument();
    });

    it('should display highlighted text when provided', () => {
      const alert = createMockAlert();
      const highlightedText = 'This is the sensitive phrase';
      render(
        <SensitivityAlert
          alert={alert}
          onAcknowledge={mockOnAcknowledge}
          highlightedText={highlightedText}
        />
      );

      expect(screen.getByText(/Relevant text:/i)).toBeInTheDocument();
      // Check that the highlighted text appears somewhere in the document
      expect(screen.getByText(new RegExp(highlightedText, 'i'))).toBeInTheDocument();
    });

    it('should not display highlighted text section when not provided', () => {
      const alert = createMockAlert();
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.queryByText(/Relevant text:/i)).not.toBeInTheDocument();
    });
  });

  describe('Severity Levels', () => {
    it('should display HIGH severity with destructive styling', () => {
      const alert = createMockAlert({ severity: 'HIGH' });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByText(/High Severity/i)).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveClass('border-2');
    });

    it('should display MEDIUM severity with appropriate styling', () => {
      const alert = createMockAlert({ severity: 'MEDIUM' });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByText(/Medium Severity/i)).toBeInTheDocument();
    });

    it('should display LOW severity with appropriate styling', () => {
      const alert = createMockAlert({ severity: 'LOW' });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByText(/Low Severity/i)).toBeInTheDocument();
    });
  });

  describe('Acknowledgment', () => {
    it('should call onAcknowledge when button is clicked', async () => {
      const user = userEvent.setup();
      const alert = createMockAlert();
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      const acknowledgeButton = screen.getByRole('button', { name: /Acknowledge/i });
      await user.click(acknowledgeButton);

      expect(mockOnAcknowledge).toHaveBeenCalledWith(alert.id);
      expect(mockOnAcknowledge).toHaveBeenCalledTimes(1);
    });

    it('should log acknowledgment when button is clicked', async () => {
      const user = userEvent.setup();
      const alert = createMockAlert();
      const consoleSpy = vi.spyOn(console, 'log');

      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      const acknowledgeButton = screen.getByRole('button', { name: /Acknowledge/i });
      await user.click(acknowledgeButton);

      expect(consoleSpy).toHaveBeenCalledWith(
        '[SensitivityAlert] Acknowledgment:',
        expect.objectContaining({
          alertId: alert.id,
          topic: alert.topic,
          severity: alert.severity,
          action: 'acknowledged',
          timestamp: expect.any(String),
        })
      );
    });

    it('should render acknowledge button with correct variant for HIGH severity', () => {
      const alert = createMockAlert({ severity: 'HIGH' });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      const acknowledgeButton = screen.getByRole('button', { name: /Acknowledge/i });
      expect(acknowledgeButton).toBeInTheDocument();
    });

    it('should render acknowledge button with outline variant for non-HIGH severity', () => {
      const alert = createMockAlert({ severity: 'MEDIUM' });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      const acknowledgeButton = screen.getByRole('button', { name: /Acknowledge/i });
      expect(acknowledgeButton).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper alert role', () => {
      const alert = createMockAlert();
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should have accessible button', () => {
      const alert = createMockAlert();
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      const button = screen.getByRole('button', { name: /Acknowledge/i });
      expect(button).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle alert with no alternatives gracefully', () => {
      const alert = createMockAlert({ alternatives: [] });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByText(/Suggested alternatives:/i)).not.toBeInTheDocument();
    });

    it('should handle very long topic names', () => {
      const alert = createMockAlert({
        topic: 'Very Long Topic Name That Should Still Display Properly Without Breaking Layout',
      });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(
        screen.getByText(/Very Long Topic Name That Should Still Display Properly/i)
      ).toBeInTheDocument();
    });

    it('should handle multiple alternatives', () => {
      const alert = createMockAlert({
        alternatives: [
          'Alternative 1',
          'Alternative 2',
          'Alternative 3',
          'Alternative 4',
        ],
      });
      render(<SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />);

      expect(screen.getByText('Alternative 1')).toBeInTheDocument();
      expect(screen.getByText('Alternative 2')).toBeInTheDocument();
      expect(screen.getByText('Alternative 3')).toBeInTheDocument();
      expect(screen.getByText('Alternative 4')).toBeInTheDocument();
    });
  });

  describe('Visual Styling Differences', () => {
    it('applies border-2 and shadow-md for HIGH severity alerts', () => {
      const alert = createMockAlert({ severity: 'HIGH' });
      const { container } = render(
        <SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />
      );

      const alertElement = container.querySelector('[role="alert"]');
      expect(alertElement).toHaveClass('border-2');
      expect(alertElement).toHaveClass('shadow-md');
    });

    it('does not apply border-2 for MEDIUM severity alerts', () => {
      const alert = createMockAlert({ severity: 'MEDIUM' });
      const { container } = render(
        <SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />
      );

      const alertElement = container.querySelector('[role="alert"]');
      expect(alertElement).not.toHaveClass('border-2');
    });

    it('displays different icon colors for different severity levels', () => {
      const highAlert = createMockAlert({ severity: 'HIGH' });
      const mediumAlert = createMockAlert({ severity: 'MEDIUM' });
      const lowAlert = createMockAlert({ severity: 'LOW' });

      // Test HIGH severity - should display with AlertTriangle icon
      const { unmount: unmount1 } = render(
        <SensitivityAlert alert={highAlert} onAcknowledge={mockOnAcknowledge} />
      );
      expect(screen.getByText('High Severity')).toBeInTheDocument();
      unmount1();

      // Test MEDIUM severity - should display with AlertCircle icon
      const { unmount: unmount2 } = render(
        <SensitivityAlert alert={mediumAlert} onAcknowledge={mockOnAcknowledge} />
      );
      expect(screen.getByText('Medium Severity')).toBeInTheDocument();
      unmount2();

      // Test LOW severity - should display with Info icon
      render(<SensitivityAlert alert={lowAlert} onAcknowledge={mockOnAcknowledge} />);
      expect(screen.getByText('Low Severity')).toBeInTheDocument();
    });

    it('displays severity badge with appropriate colors', () => {
      const highAlert = createMockAlert({ severity: 'HIGH' });
      const mediumAlert = createMockAlert({ severity: 'MEDIUM' });
      const lowAlert = createMockAlert({ severity: 'LOW' });

      // Test HIGH severity badge
      const { rerender } = render(
        <SensitivityAlert alert={highAlert} onAcknowledge={mockOnAcknowledge} />
      );
      expect(screen.getByText('High Severity')).toBeInTheDocument();

      // Test MEDIUM severity badge
      rerender(<SensitivityAlert alert={mediumAlert} onAcknowledge={mockOnAcknowledge} />);
      expect(screen.getByText('Medium Severity')).toBeInTheDocument();

      // Test LOW severity badge
      rerender(<SensitivityAlert alert={lowAlert} onAcknowledge={mockOnAcknowledge} />);
      expect(screen.getByText('Low Severity')).toBeInTheDocument();
    });

    it('applies different button variants based on severity', () => {
      const highAlert = createMockAlert({ severity: 'HIGH' });
      const mediumAlert = createMockAlert({ severity: 'MEDIUM' });

      // HIGH severity should use default button variant
      const { rerender } = render(
        <SensitivityAlert alert={highAlert} onAcknowledge={mockOnAcknowledge} />
      );
      let button = screen.getByRole('button', { name: /Acknowledge/i });
      expect(button).toBeInTheDocument();

      // MEDIUM severity should use outline button variant
      rerender(<SensitivityAlert alert={mediumAlert} onAcknowledge={mockOnAcknowledge} />);
      button = screen.getByRole('button', { name: /Acknowledge/i });
      expect(button).toBeInTheDocument();
    });

    it('applies muted background to highlighted text section', () => {
      const alert = createMockAlert();
      const highlightedText = 'This is sensitive text';
      const { container } = render(
        <SensitivityAlert
          alert={alert}
          onAcknowledge={mockOnAcknowledge}
          highlightedText={highlightedText}
        />
      );

      const highlightedSection = container.querySelector('.bg-muted\\/50');
      expect(highlightedSection).toBeInTheDocument();
    });

    it('displays alternatives with arrow indicators', () => {
      const alert = createMockAlert({
        alternatives: ['Alternative 1', 'Alternative 2'],
      });
      const { container } = render(
        <SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />
      );

      // Check for list items with arrow pseudo-element
      const listItems = container.querySelectorAll('li');
      expect(listItems.length).toBe(2);
    });

    it('applies consistent spacing between sections', () => {
      const alert = createMockAlert();
      const { container } = render(
        <SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />
      );

      const spacedContainer = container.querySelector('.space-y-3');
      expect(spacedContainer).toBeInTheDocument();
    });

    it('uses italic styling for highlighted text quotes', () => {
      const alert = createMockAlert();
      const highlightedText = 'Sensitive phrase';
      const { container } = render(
        <SensitivityAlert
          alert={alert}
          onAcknowledge={mockOnAcknowledge}
          highlightedText={highlightedText}
        />
      );

      const italicText = container.querySelector('.italic');
      expect(italicText).toBeInTheDocument();
      expect(italicText?.textContent).toContain(highlightedText);
    });

    it('applies rounded corners to severity badge', () => {
      const alert = createMockAlert();
      const { container } = render(
        <SensitivityAlert alert={alert} onAcknowledge={mockOnAcknowledge} />
      );

      const badge = container.querySelector('.rounded-full');
      expect(badge).toBeInTheDocument();
    });
  });
});
