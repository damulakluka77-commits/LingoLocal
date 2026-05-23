import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../../test/test-utils';
import userEvent from '@testing-library/user-event';
import { TouchTarget } from './TouchTarget';

describe('TouchTarget', () => {
  it('renders button with children', () => {
    render(<TouchTarget>Click me</TouchTarget>);
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('has minimum 44px touch target', () => {
    render(<TouchTarget>Button</TouchTarget>);
    const button = screen.getByRole('button');
    
    expect(button).toHaveClass('min-h-[44px]');
    expect(button).toHaveClass('min-w-[44px]');
  });

  it('handles click events', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();
    
    render(<TouchTarget onClick={handleClick}>Click</TouchTarget>);
    await user.click(screen.getByRole('button'));
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('applies variant styles', () => {
    const { rerender } = render(<TouchTarget variant="default">Default</TouchTarget>);
    let button = screen.getByRole('button');
    expect(button).toHaveClass('bg-primary');
    
    rerender(<TouchTarget variant="icon">Icon</TouchTarget>);
    button = screen.getByRole('button');
    expect(button).toHaveClass('p-2');
    
    rerender(<TouchTarget variant="text">Text</TouchTarget>);
    button = screen.getByRole('button');
    expect(button).toHaveClass('px-2');
  });

  it('can be disabled', () => {
    render(<TouchTarget disabled>Disabled</TouchTarget>);
    const button = screen.getByRole('button');
    
    expect(button).toBeDisabled();
    expect(button).toHaveClass('disabled:opacity-50');
  });

  it('applies custom className', () => {
    render(<TouchTarget className="custom-class">Button</TouchTarget>);
    expect(screen.getByRole('button')).toHaveClass('custom-class');
  });
});
