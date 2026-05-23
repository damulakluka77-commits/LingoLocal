import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { ChatProvider, useChatContext, type ChatSession } from './ChatContext';
import type { Translation } from '../services/api-client.service';

describe('ChatContext', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('ChatProvider', () => {
    it('should provide initial session state', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      expect(result.current.session).toEqual({
        inputText: '',
        sourceLanguage: 'en',
        targetLanguage: 'ha',
        isLoading: false,
        currentTranslation: null,
        error: null,
      });
    });

    it('should accept custom initial state', () => {
      const initialState: Partial<ChatSession> = {
        inputText: 'Hello world',
        sourceLanguage: 'en',
        targetLanguage: 'yo',
      };

      const { result } = renderHook(() => useChatContext(), {
        wrapper: ({ children }) => (
          <ChatProvider initialState={initialState}>{children}</ChatProvider>
        ),
      });

      expect(result.current.session.inputText).toBe('Hello world');
      expect(result.current.session.sourceLanguage).toBe('en');
      expect(result.current.session.targetLanguage).toBe('yo');
    });

    it('should throw error when used outside provider', () => {
      // Suppress console.error for this test
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        renderHook(() => useChatContext());
      }).toThrow('useChatContext must be used within a ChatProvider');

      consoleError.mockRestore();
    });
  });

  describe('State Updates', () => {
    it('should update input text', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setInputText('Hello world');
      });

      expect(result.current.session.inputText).toBe('Hello world');
    });

    it('should update source language', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setSourceLanguage('yo');
      });

      expect(result.current.session.sourceLanguage).toBe('yo');
    });

    it('should update target language', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setTargetLanguage('ig');
      });

      expect(result.current.session.targetLanguage).toBe('ig');
    });

    it('should update loading state', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setIsLoading(true);
      });

      expect(result.current.session.isLoading).toBe(true);

      act(() => {
        result.current.setIsLoading(false);
      });

      expect(result.current.session.isLoading).toBe(false);
    });

    it('should update current translation', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      const mockTranslation: Translation = {
        id: 'test-id',
        originalText: 'Hello',
        translatedText: 'Sannu',
        sourceLanguage: 'en',
        targetLanguage: 'ha',
        timestamp: Date.now(),
        confidence: 0.95,
      };

      act(() => {
        result.current.setCurrentTranslation(mockTranslation);
      });

      expect(result.current.session.currentTranslation).toEqual(mockTranslation);
    });

    it('should update error state', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      const mockError = new Error('Translation failed');

      act(() => {
        result.current.setError(mockError);
      });

      expect(result.current.session.error).toEqual(mockError);
    });

    it('should reset session to initial state', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      // Modify session state
      act(() => {
        result.current.setInputText('Hello world');
        result.current.setSourceLanguage('yo');
        result.current.setTargetLanguage('ig');
        result.current.setIsLoading(true);
        result.current.setError(new Error('Test error'));
      });

      // Reset session
      act(() => {
        result.current.resetSession();
      });

      expect(result.current.session).toEqual({
        inputText: '',
        sourceLanguage: 'en',
        targetLanguage: 'ha',
        isLoading: false,
        currentTranslation: null,
        error: null,
      });
    });
  });

  describe('Debounced Input Handling', () => {
    it('should debounce input text with 400ms delay', async () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      // Initial debounced value should be empty
      expect(result.current.debouncedInputText).toBe('');

      // Update input text
      act(() => {
        result.current.setInputText('H');
      });

      // Debounced value should not update immediately
      expect(result.current.debouncedInputText).toBe('');

      // Advance timers by 200ms (less than 400ms)
      await act(async () => {
        vi.advanceTimersByTime(200);
      });

      // Debounced value should still not update
      expect(result.current.debouncedInputText).toBe('');

      // Update input text again (resets debounce timer)
      act(() => {
        result.current.setInputText('He');
      });

      // Advance timers by 200ms
      await act(async () => {
        vi.advanceTimersByTime(200);
      });

      // Debounced value should still not update (timer was reset)
      expect(result.current.debouncedInputText).toBe('');

      // Advance timers by another 200ms (total 400ms since last update)
      await act(async () => {
        vi.advanceTimersByTime(200);
      });

      // Now debounced value should update
      expect(result.current.debouncedInputText).toBe('He');
    });

    it('should update debounced value after 400ms of no changes', async () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setInputText('Hello world');
      });

      // Advance timers by exactly 400ms
      await act(async () => {
        vi.advanceTimersByTime(400);
      });

      expect(result.current.debouncedInputText).toBe('Hello world');
    });

    it('should handle rapid input changes correctly', async () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      // Simulate rapid typing
      const inputs = ['H', 'He', 'Hel', 'Hell', 'Hello'];
      
      for (const text of inputs) {
        act(() => {
          result.current.setInputText(text);
        });
        // Advance by 100ms between each keystroke
        await act(async () => {
          vi.advanceTimersByTime(100);
        });
      }

      // Debounced value should still be empty (timer keeps resetting)
      expect(result.current.debouncedInputText).toBe('');

      // Advance by 400ms after last keystroke
      await act(async () => {
        vi.advanceTimersByTime(400);
      });

      // Now debounced value should be the final input
      expect(result.current.debouncedInputText).toBe('Hello');
    });
  });

  describe('State Synchronization (Requirement 7.1, 7.4)', () => {
    it('should update UI state immediately when translation is initiated', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      // Simulate translation initiation
      act(() => {
        result.current.setInputText('Hello');
        result.current.setIsLoading(true);
      });

      // UI state should update immediately (synchronously)
      expect(result.current.session.inputText).toBe('Hello');
      expect(result.current.session.isLoading).toBe(true);
    });

    it('should synchronize state between multiple consumers', () => {
      // Create a wrapper component that renders multiple consumers
      const TestComponent = () => {
        const context1 = useChatContext();
        const context2 = useChatContext();
        
        return {
          context1,
          context2,
        };
      };

      const { result } = renderHook(() => TestComponent(), {
        wrapper: ChatProvider,
      });

      // Update state from first consumer
      act(() => {
        result.current.context1.setInputText('Synchronized text');
      });

      // Both consumers should see the same state
      expect(result.current.context1.session.inputText).toBe('Synchronized text');
      expect(result.current.context2.session.inputText).toBe('Synchronized text');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty input text', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setInputText('');
      });

      expect(result.current.session.inputText).toBe('');
    });

    it('should handle null translation', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setCurrentTranslation(null);
      });

      expect(result.current.session.currentTranslation).toBeNull();
    });

    it('should handle null error', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setError(null);
      });

      expect(result.current.session.error).toBeNull();
    });

    it('should handle same language selection', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      act(() => {
        result.current.setSourceLanguage('en');
        result.current.setTargetLanguage('en');
      });

      expect(result.current.session.sourceLanguage).toBe('en');
      expect(result.current.session.targetLanguage).toBe('en');
    });

    it('should handle very long input text', () => {
      const { result } = renderHook(() => useChatContext(), {
        wrapper: ChatProvider,
      });

      const longText = 'a'.repeat(10000);

      act(() => {
        result.current.setInputText(longText);
      });

      expect(result.current.session.inputText).toBe(longText);
    });
  });
});
