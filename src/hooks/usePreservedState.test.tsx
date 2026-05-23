import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePreservedState } from './usePreservedState';

describe('usePreservedState', () => {
  beforeEach(() => {
    sessionStorage.clear();
    
    // Mock screen.orientation for useOrientation hook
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
    sessionStorage.clear();
  });

  it('initializes with provided value', () => {
    const { result } = renderHook(() => usePreservedState('initial value'));
    
    expect(result.current[0]).toBe('initial value');
  });

  it('updates state when setState is called', () => {
    const { result } = renderHook(() => usePreservedState('initial'));
    
    act(() => {
      result.current[1]('updated');
    });
    
    expect(result.current[0]).toBe('updated');
  });

  it('persists state to sessionStorage when key provided', () => {
    const { result } = renderHook(() => 
      usePreservedState('test value', 'test-key')
    );
    
    act(() => {
      result.current[1]('new value');
    });
    
    const stored = sessionStorage.getItem('preserved_test-key');
    expect(stored).toBe(JSON.stringify('new value'));
  });

  it('restores state from sessionStorage on mount', () => {
    sessionStorage.setItem('preserved_restore-key', JSON.stringify('restored value'));
    
    const { result } = renderHook(() => 
      usePreservedState('initial', 'restore-key')
    );
    
    expect(result.current[0]).toBe('restored value');
  });

  it('preserves state across orientation changes', () => {
    const { result } = renderHook(() => 
      usePreservedState({ text: 'user input' }, 'form-data')
    );
    
    const initialState = result.current[0];
    
    // Simulate orientation change
    act(() => {
      (window.screen.orientation as any).type = 'landscape-primary';
      window.dispatchEvent(new Event('orientationchange'));
    });
    
    // State should be preserved
    expect(result.current[0]).toEqual(initialState);
  });

  it('handles complex objects', () => {
    const complexObject = {
      text: 'translation text',
      sourceLang: 'en',
      targetLang: 'es',
      timestamp: Date.now(),
    };
    
    const { result } = renderHook(() => 
      usePreservedState(complexObject, 'complex-key')
    );
    
    expect(result.current[0]).toEqual(complexObject);
    
    const stored = sessionStorage.getItem('preserved_complex-key');
    expect(JSON.parse(stored!)).toEqual(complexObject);
  });

  it('handles sessionStorage errors gracefully', () => {
    // Mock sessionStorage to throw error
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('Storage full');
      });
    
    const { result } = renderHook(() => 
      usePreservedState('value', 'error-key')
    );
    
    // Should not throw, just log warning
    act(() => {
      result.current[1]('new value');
    });
    
    expect(result.current[0]).toBe('new value');
    
    setItemSpy.mockRestore();
  });

  it('works without storage key', () => {
    const { result } = renderHook(() => usePreservedState('no key'));
    
    act(() => {
      result.current[1]('updated');
    });
    
    expect(result.current[0]).toBe('updated');
    expect(sessionStorage.length).toBe(0);
  });
});
