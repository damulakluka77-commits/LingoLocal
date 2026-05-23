import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOrientation } from './useOrientation';

describe('useOrientation', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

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
  });

  afterEach(() => {
    window.innerWidth = originalInnerWidth;
    window.innerHeight = originalInnerHeight;
  });

  it('returns portrait orientation when height > width', () => {
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    const { result } = renderHook(() => useOrientation());
    
    expect(result.current.orientation).toBe('portrait');
    expect(result.current.isPortrait).toBe(true);
    expect(result.current.isLandscape).toBe(false);
  });

  it('returns landscape orientation when width > height', () => {
    window.innerWidth = 667;
    window.innerHeight = 375;
    
    // Update screen.orientation mock
    (window.screen.orientation as any).type = 'landscape-primary';
    
    const { result } = renderHook(() => useOrientation());
    
    expect(result.current.orientation).toBe('landscape');
    expect(result.current.isLandscape).toBe(true);
    expect(result.current.isPortrait).toBe(false);
  });

  it('returns angle from screen.orientation API', () => {
    (window.screen.orientation as any).angle = 90;
    
    const { result } = renderHook(() => useOrientation());
    
    expect(result.current.angle).toBe(90);
  });

  it('updates orientation on orientationchange event', () => {
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    const { result } = renderHook(() => useOrientation());
    
    expect(result.current.orientation).toBe('portrait');
    
    // Simulate orientation change
    act(() => {
      window.innerWidth = 667;
      window.innerHeight = 375;
      (window.screen.orientation as any).type = 'landscape-primary';
      window.dispatchEvent(new Event('orientationchange'));
    });
    
    expect(result.current.orientation).toBe('landscape');
  });

  it('updates orientation on resize event', () => {
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    const { result } = renderHook(() => useOrientation());
    
    expect(result.current.orientation).toBe('portrait');
    
    // Simulate resize that changes orientation
    act(() => {
      window.innerWidth = 667;
      window.innerHeight = 375;
      // Update screen.orientation mock to match new dimensions
      (window.screen.orientation as any).type = 'landscape-primary';
      window.dispatchEvent(new Event('resize'));
    });
    
    expect(result.current.orientation).toBe('landscape');
  });

  it('handles missing screen.orientation API gracefully', () => {
    // Remove screen.orientation
    Object.defineProperty(window, 'screen', {
      writable: true,
      value: {},
    });
    
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    const { result } = renderHook(() => useOrientation());
    
    expect(result.current.orientation).toBe('portrait');
  });
});
