import { describe, it, expect } from 'vitest';
import { render, screen } from '../../test/test-utils';
import { ResponsiveStack } from './ResponsiveStack';

describe('ResponsiveStack', () => {
  it('renders children correctly', () => {
    render(
      <ResponsiveStack>
        <div>Item 1</div>
        <div>Item 2</div>
      </ResponsiveStack>
    );
    
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  it('applies vertical direction by default', () => {
    const { container } = render(
      <ResponsiveStack>
        <div>Item</div>
      </ResponsiveStack>
    );
    
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass('flex');
    expect(stack).toHaveClass('flex-col');
  });

  it('applies horizontal direction', () => {
    const { container } = render(
      <ResponsiveStack direction="horizontal">
        <div>Item</div>
      </ResponsiveStack>
    );
    
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass('flex-row');
  });

  it('applies responsive direction', () => {
    const { container } = render(
      <ResponsiveStack direction="responsive">
        <div>Item</div>
      </ResponsiveStack>
    );
    
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass('flex-col');
    expect(stack).toHaveClass('md:flex-row');
  });

  it('applies small spacing', () => {
    const { container } = render(
      <ResponsiveStack spacing="sm">
        <div>Item</div>
      </ResponsiveStack>
    );
    
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass('gap-2');
  });

  it('applies medium spacing by default', () => {
    const { container } = render(
      <ResponsiveStack>
        <div>Item</div>
      </ResponsiveStack>
    );
    
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass('gap-4');
  });

  it('applies large spacing', () => {
    const { container } = render(
      <ResponsiveStack spacing="lg">
        <div>Item</div>
      </ResponsiveStack>
    );
    
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass('gap-6');
  });

  it('applies custom className', () => {
    const { container } = render(
      <ResponsiveStack className="custom-stack">
        <div>Item</div>
      </ResponsiveStack>
    );
    
    expect(container.firstChild).toHaveClass('custom-stack');
  });
});
