import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTheme } from './useTheme';

// Mock localStorage at module level
const localStorageMock: { [key: string]: string } = {};
const getItemSpy = vi.fn((key: string) => localStorageMock[key] || null);
const setItemSpy = vi.fn((key: string, value: string) => {
  localStorageMock[key] = value;
});

Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: getItemSpy,
    setItem: setItemSpy,
    removeItem: vi.fn((key: string) => {
      delete localStorageMock[key];
    }),
    clear: vi.fn(() => {
      Object.keys(localStorageMock).forEach(key => delete localStorageMock[key]);
    }),
  },
  writable: true,
});

describe('useTheme', () => {
  let matchMediaMock: any;

  beforeEach(() => {
    // Clear localStorage mock
    Object.keys(localStorageMock).forEach(key => delete localStorageMock[key]);
    vi.clearAllMocks();

    // Mock matchMedia
    matchMediaMock = {
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    window.matchMedia = vi.fn(() => matchMediaMock);
  });

  afterEach(() => {
    vi.clearAllMocks();
    document.documentElement.classList.remove('light', 'dark');
  });

  it('defaults to dark theme when no stored preference', () => {
    const { result } = renderHook(() => useTheme());
    
    expect(result.current.theme).toBe('dark');
    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('respects stored theme preference', () => {
    localStorageMock['lingolocal-theme'] = 'dark';
    
    const { result } = renderHook(() => useTheme());
    
    expect(result.current.theme).toBe('dark');
    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('respects existing stored preferences over new default', () => {
    // Test that all three stored values override the 'dark' default
    const storedThemes: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
    
    storedThemes.forEach(storedTheme => {
      // Clear and set the stored theme
      Object.keys(localStorageMock).forEach(key => delete localStorageMock[key]);
      localStorageMock['lingolocal-theme'] = storedTheme;
      
      const { result } = renderHook(() => useTheme());
      
      // Verify the stored preference is used instead of the default
      expect(result.current.theme).toBe(storedTheme);
      
      // Verify resolved theme is correct for each case
      if (storedTheme === 'light') {
        expect(result.current.resolvedTheme).toBe('light');
      } else if (storedTheme === 'dark') {
        expect(result.current.resolvedTheme).toBe('dark');
      } else if (storedTheme === 'system') {
        // System theme resolves based on matchMedia (mocked as false = light)
        expect(result.current.resolvedTheme).toBe('light');
      }
    });
  });

  it('applies dark class to document when dark theme is active', () => {
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.setTheme('dark');
    });
    
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });

  it('applies light class to document when light theme is active', () => {
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.setTheme('light');
    });
    
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('persists theme preference to localStorage', () => {
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.setTheme('dark');
    });
    
    expect(localStorage.setItem).toHaveBeenCalledWith('lingolocal-theme', 'dark');
  });

  it('resolves system theme to dark when system prefers dark', () => {
    matchMediaMock.matches = true;
    
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.setTheme('system');
    });
    
    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('resolves system theme to light when system prefers light', () => {
    matchMediaMock.matches = false;
    
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.setTheme('system');
    });
    
    expect(result.current.resolvedTheme).toBe('light');
  });

  it('listens for system theme changes', () => {
    renderHook(() => useTheme());
    
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
    expect(matchMediaMock.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('updates resolved theme when system theme changes', () => {
    matchMediaMock.matches = false;
    const { result } = renderHook(() => useTheme());
    
    act(() => {
      result.current.setTheme('system');
    });
    
    expect(result.current.resolvedTheme).toBe('light');
    
    // Simulate system theme change to dark
    matchMediaMock.matches = true;
    act(() => {
      const changeHandler = matchMediaMock.addEventListener.mock.calls[0][1];
      changeHandler({ matches: true });
    });
    
    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('cleans up event listener on unmount', () => {
    const { unmount } = renderHook(() => useTheme());
    
    unmount();
    
    expect(matchMediaMock.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });
});
