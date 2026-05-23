import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '../../test/test-utils';
import { OrientationAwareLayout } from './OrientationAwareLayout';

describe('OrientationAwareLayout', () => {
  beforeEach(() => {
    // Mock screen.orientation API
    Object.defineProperty(window, 'screen', {
      writable: true,
      value: {
        orientation: {
          type: 'portrait-primary',
          angle: 0,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        },
      },
    });
    
    window.innerWidth = 375;
    window.innerHeight = 667;
  });

  it('renders children correctly', () => {
    render(
      <OrientationAwareLayout>
        <div>Test Content</div>
      </OrientationAwareLayout>
    );
    
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('applies portrait data attribute in portrait mode', () => {
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    const { container } = render(
      <OrientationAwareLayout>
        <div>Content</div>
      </OrientationAwareLayout>
    );
    
    const layout = container.firstChild as HTMLElement;
    expect(layout.getAttribute('data-orientation')).toBe('portrait');
  });

  it('applies landscape data attribute in landscape mode', () => {
    window.innerWidth = 667;
    window.innerHeight = 375;
    (window.screen.orientation as any).type = 'landscape-primary';
    
    const { container } = render(
      <OrientationAwareLayout>
        <div>Content</div>
      </OrientationAwareLayout>
    );
    
    const layout = container.firstChild as HTMLElement;
    expect(layout.getAttribute('data-orientation')).toBe('landscape');
  });

  it('applies custom className', () => {
    const { container } = render(
      <OrientationAwareLayout className="custom-class">
        <div>Content</div>
      </OrientationAwareLayout>
    );
    
    const layout = container.firstChild as HTMLElement;
    expect(layout.className).toContain('custom-class');
  });

  it('applies portraitClassName in portrait mode', () => {
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    const { container } = render(
      <OrientationAwareLayout portraitClassName="portrait-specific">
        <div>Content</div>
      </OrientationAwareLayout>
    );
    
    const layout = container.firstChild as HTMLElement;
    expect(layout.className).toContain('portrait-specific');
  });

  it('applies landscapeClassName in landscape mode', () => {
    window.innerWidth = 667;
    window.innerHeight = 375;
    (window.screen.orientation as any).type = 'landscape-primary';
    
    const { container } = render(
      <OrientationAwareLayout landscapeClassName="landscape-specific">
        <div>Content</div>
      </OrientationAwareLayout>
    );
    
    const layout = container.firstChild as HTMLElement;
    expect(layout.className).toContain('landscape-specific');
  });

  it('includes transition classes for smooth orientation changes', () => {
    const { container } = render(
      <OrientationAwareLayout>
        <div>Content</div>
      </OrientationAwareLayout>
    );
    
    const layout = container.firstChild as HTMLElement;
    expect(layout.className).toContain('transition-all');
    expect(layout.className).toContain('duration-300');
  });

  it('combines all className props correctly', () => {
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    const { container } = render(
      <OrientationAwareLayout 
        className="base-class"
        portraitClassName="portrait-class"
        landscapeClassName="landscape-class"
      >
        <div>Content</div>
      </OrientationAwareLayout>
    );
    
    const layout = container.firstChild as HTMLElement;
    expect(layout.className).toContain('base-class');
    expect(layout.className).toContain('portrait-class');
    expect(layout.className).not.toContain('landscape-class');
  });
});
