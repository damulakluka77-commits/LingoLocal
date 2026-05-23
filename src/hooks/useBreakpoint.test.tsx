import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useBreakpoint } from './useBreakpoint';

describe('useBreakpoint', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    // Mock window.innerWidth
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });
  });

  afterEach(() => {
    window.innerWidth = originalInnerWidth;
  });

  it('returns desktop breakpoint for 1024px width', () => {
    window.innerWidth = 1024;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.breakpoint).toBe('desktop');
    expect(result.current.isDesktop).toBe(true);
    expect(result.current.isMobile).toBe(false);
  });

  it('returns mobile breakpoint for 320px width', () => {
    window.innerWidth = 320;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.breakpoint).toBe('mobile');
    expect(result.current.isMobile).toBe(true);
    expect(result.current.isDesktop).toBe(false);
  });

  it('returns tablet breakpoint for 768px width', () => {
    window.innerWidth = 768;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.breakpoint).toBe('tablet');
    expect(result.current.isTablet).toBe(true);
    expect(result.current.isMobile).toBe(false);
  });

  it('returns wide breakpoint for 1536px width', () => {
    window.innerWidth = 1536;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.breakpoint).toBe('wide');
    expect(result.current.isWide).toBe(true);
  });

  it('updates on window resize', () => {
    window.innerWidth = 1024;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.breakpoint).toBe('desktop');
    
    act(() => {
      window.innerWidth = 320;
      window.dispatchEvent(new Event('resize'));
    });
    
    expect(result.current.breakpoint).toBe('mobile');
  });

  it('returns current width', () => {
    window.innerWidth = 1024;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.width).toBe(1024);
  });

  it('handles minimum width (320px)', () => {
    window.innerWidth = 320;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.breakpoint).toBe('mobile');
    expect(result.current.width).toBe(320);
  });

  it('handles maximum width (2560px)', () => {
    window.innerWidth = 2560;
    const { result } = renderHook(() => useBreakpoint());
    
    expect(result.current.breakpoint).toBe('wide');
    expect(result.current.width).toBe(2560);
  });
});
