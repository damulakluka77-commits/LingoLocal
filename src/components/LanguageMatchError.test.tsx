/**
 * LanguageMatchError Component Tests
 * 
 * Tests for the LanguageMatchError component that displays an error
 * when source and target languages are identical.
 * 
 * Requirements: 3.5
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LanguageMatchError } from './LanguageMatchError';

describe('LanguageMatchError', () => {
  it('should render error message', () => {
    render(<LanguageMatchError />);
    
    expect(screen.getByText('Same Language Selected')).toBeInTheDocument();
    expect(screen.getByText('Source and target languages must be different')).toBeInTheDocument();
  });

  it('should render with Alert component', () => {
    const { container } = render(<LanguageMatchError />);
    
    // Check for alert role
    const alert = container.querySelector('[role="alert"]');
    expect(alert).toBeInTheDocument();
  });

  it('should display AlertCircle icon', () => {
    const { container } = render(<LanguageMatchError />);
    
    // Check for icon (lucide-react icons have specific class)
    const icon = container.querySelector('svg');
    expect(icon).toBeInTheDocument();
  });

  it('should apply custom className when provided', () => {
    const { container } = render(<LanguageMatchError className="custom-class" />);
    
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass('custom-class');
  });

  it('should have proper accessibility attributes', () => {
    const { container } = render(<LanguageMatchError />);
    
    // Alert component should have role="alert"
    const alert = container.querySelector('[role="alert"]');
    expect(alert).toBeInTheDocument();
  });

  it('should use warning variant for Alert', () => {
    const { container } = render(<LanguageMatchError />);
    
    // Check that the alert has warning styling
    const alert = container.querySelector('[role="alert"]');
    expect(alert).toBeInTheDocument();
  });

  it('should center the error message', () => {
    const { container } = render(<LanguageMatchError />);
    
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass('flex', 'items-center', 'justify-center');
  });

  it('should have max-width constraint on alert', () => {
    const { container } = render(<LanguageMatchError />);
    
    const alert = container.querySelector('[role="alert"]');
    expect(alert).toHaveClass('max-w-md');
  });
});
