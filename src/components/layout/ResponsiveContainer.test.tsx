import { describe, it, expect } from 'vitest';
import { render, screen } from '../../test/test-utils';
import { ResponsiveContainer } from './ResponsiveContainer';

describe('ResponsiveContainer', () => {
  it('renders children correctly', () => {
    render(
      <ResponsiveContainer>
        <div>Test Content</div>
      </ResponsiveContainer>
    );
    
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <ResponsiveContainer className="custom-class">
        <div>Test</div>
      </ResponsiveContainer>
    );
    
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('has responsive padding classes', () => {
    const { container } = render(
      <ResponsiveContainer>
        <div>Test</div>
      </ResponsiveContainer>
    );
    
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass('px-4');
  });

  it('has max-width constraints', () => {
    const { container } = render(
      <ResponsiveContainer>
        <div>Test</div>
      </ResponsiveContainer>
    );
    
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain('max-w-');
  });
});
