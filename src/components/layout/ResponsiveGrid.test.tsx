import { describe, it, expect } from 'vitest';
import { render, screen } from '../../test/test-utils';
import { ResponsiveGrid } from './ResponsiveGrid';

describe('ResponsiveGrid', () => {
  it('renders children correctly', () => {
    render(
      <ResponsiveGrid>
        <div>Item 1</div>
        <div>Item 2</div>
      </ResponsiveGrid>
    );
    
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  it('applies default grid columns', () => {
    const { container } = render(
      <ResponsiveGrid>
        <div>Item</div>
      </ResponsiveGrid>
    );
    
    const grid = container.firstChild as HTMLElement;
    expect(grid).toHaveClass('grid');
    expect(grid).toHaveClass('grid-cols-1');
  });

  it('applies custom column configuration', () => {
    const { container } = render(
      <ResponsiveGrid columns={{ mobile: 2, tablet: 3, desktop: 4 }}>
        <div>Item</div>
      </ResponsiveGrid>
    );
    
    const grid = container.firstChild as HTMLElement;
    expect(grid).toHaveClass('grid-cols-2');
    expect(grid).toHaveClass('md:grid-cols-3');
    expect(grid).toHaveClass('lg:grid-cols-4');
  });

  it('applies custom className', () => {
    const { container } = render(
      <ResponsiveGrid className="custom-grid">
        <div>Item</div>
      </ResponsiveGrid>
    );
    
    expect(container.firstChild).toHaveClass('custom-grid');
  });

  it('has responsive gap spacing', () => {
    const { container } = render(
      <ResponsiveGrid>
        <div>Item</div>
      </ResponsiveGrid>
    );
    
    const grid = container.firstChild as HTMLElement;
    expect(grid).toHaveClass('gap-4');
    expect(grid).toHaveClass('md:gap-6');
    expect(grid).toHaveClass('lg:gap-8');
  });
});
