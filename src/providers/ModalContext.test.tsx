import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { ModalProvider, useModalContext } from './ModalContext';
import type { CulturalContextCard } from '../services/api-client.service';

describe('ModalContext', () => {
  describe('ModalProvider', () => {
    it('should provide initial state', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      expect(result.current.state).toEqual({
        isOpen: false,
        translationId: null,
        culturalCards: [],
      });
    });

    it('should accept custom initial state', () => {
      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          phrase: 'Test phrase',
          literalTranslation: 'Test literal',
          culturalMeaning: 'Test meaning',
          usageContext: 'Test context',
          type: 'PROVERB',
          position: { start: 0, end: 10 },
        },
      ];

      const { result } = renderHook(() => useModalContext(), {
        wrapper: ({ children }) => (
          <ModalProvider
            initialState={{
              isOpen: true,
              translationId: 'test-id',
              culturalCards: mockCulturalCards,
            }}
          >
            {children}
          </ModalProvider>
        ),
      });

      expect(result.current.state).toEqual({
        isOpen: true,
        translationId: 'test-id',
        culturalCards: mockCulturalCards,
      });
    });
  });

  describe('openModal', () => {
    it('should open modal with translation ID and cultural cards', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          phrase: 'Test phrase',
          literalTranslation: 'Test literal',
          culturalMeaning: 'Test meaning',
          usageContext: 'Test context',
          type: 'IDIOM',
          position: { start: 0, end: 10 },
        },
      ];

      act(() => {
        result.current.openModal('translation-123', mockCulturalCards);
      });

      expect(result.current.state).toEqual({
        isOpen: true,
        translationId: 'translation-123',
        culturalCards: mockCulturalCards,
      });
    });

    it('should handle opening modal with empty cultural cards array', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      act(() => {
        result.current.openModal('translation-456', []);
      });

      expect(result.current.state).toEqual({
        isOpen: true,
        translationId: 'translation-456',
        culturalCards: [],
      });
    });

    it('should handle opening modal with multiple cultural cards', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          phrase: 'First phrase',
          literalTranslation: 'First literal',
          culturalMeaning: 'First meaning',
          usageContext: 'First context',
          type: 'PROVERB',
          position: { start: 0, end: 10 },
        },
        {
          id: 'card-2',
          phrase: 'Second phrase',
          literalTranslation: 'Second literal',
          culturalMeaning: 'Second meaning',
          usageContext: 'Second context',
          type: 'CUSTOM',
          position: { start: 15, end: 25 },
          taboos: ['Avoid in formal settings'],
          regionalContext: 'Lagos',
          respectProtocol: 'Elder greeting',
        },
      ];

      act(() => {
        result.current.openModal('translation-789', mockCulturalCards);
      });

      expect(result.current.state.culturalCards).toHaveLength(2);
      expect(result.current.state.culturalCards[0].id).toBe('card-1');
      expect(result.current.state.culturalCards[1].id).toBe('card-2');
    });
  });

  describe('closeModal', () => {
    it('should close modal and reset state', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      const mockCulturalCards: CulturalContextCard[] = [
        {
          id: 'card-1',
          phrase: 'Test phrase',
          literalTranslation: 'Test literal',
          culturalMeaning: 'Test meaning',
          usageContext: 'Test context',
          type: 'PROVERB',
          position: { start: 0, end: 10 },
        },
      ];

      // Open modal first
      act(() => {
        result.current.openModal('translation-123', mockCulturalCards);
      });

      expect(result.current.state.isOpen).toBe(true);

      // Close modal
      act(() => {
        result.current.closeModal();
      });

      expect(result.current.state).toEqual({
        isOpen: false,
        translationId: null,
        culturalCards: [],
      });
    });

    it('should handle closing already closed modal', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      // Modal is already closed
      expect(result.current.state.isOpen).toBe(false);

      // Close modal again
      act(() => {
        result.current.closeModal();
      });

      expect(result.current.state).toEqual({
        isOpen: false,
        translationId: null,
        culturalCards: [],
      });
    });
  });

  describe('useModalContext hook', () => {
    it('should throw error when used outside ModalProvider', () => {
      expect(() => {
        renderHook(() => useModalContext());
      }).toThrow('useModalContext must be used within a ModalProvider');
    });
  });

  describe('state transitions', () => {
    it('should handle multiple open/close cycles', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      const mockCards1: CulturalContextCard[] = [
        {
          id: 'card-1',
          phrase: 'First',
          literalTranslation: 'First literal',
          culturalMeaning: 'First meaning',
          usageContext: 'First context',
          type: 'PROVERB',
          position: { start: 0, end: 5 },
        },
      ];

      const mockCards2: CulturalContextCard[] = [
        {
          id: 'card-2',
          phrase: 'Second',
          literalTranslation: 'Second literal',
          culturalMeaning: 'Second meaning',
          usageContext: 'Second context',
          type: 'IDIOM',
          position: { start: 0, end: 6 },
        },
      ];

      // First cycle
      act(() => {
        result.current.openModal('translation-1', mockCards1);
      });
      expect(result.current.state.isOpen).toBe(true);
      expect(result.current.state.translationId).toBe('translation-1');

      act(() => {
        result.current.closeModal();
      });
      expect(result.current.state.isOpen).toBe(false);

      // Second cycle
      act(() => {
        result.current.openModal('translation-2', mockCards2);
      });
      expect(result.current.state.isOpen).toBe(true);
      expect(result.current.state.translationId).toBe('translation-2');
      expect(result.current.state.culturalCards[0].id).toBe('card-2');

      act(() => {
        result.current.closeModal();
      });
      expect(result.current.state.isOpen).toBe(false);
    });

    it('should replace modal content when opening with different translation', () => {
      const { result } = renderHook(() => useModalContext(), {
        wrapper: ModalProvider,
      });

      const mockCards1: CulturalContextCard[] = [
        {
          id: 'card-1',
          phrase: 'First',
          literalTranslation: 'First literal',
          culturalMeaning: 'First meaning',
          usageContext: 'First context',
          type: 'PROVERB',
          position: { start: 0, end: 5 },
        },
      ];

      const mockCards2: CulturalContextCard[] = [
        {
          id: 'card-2',
          phrase: 'Second',
          literalTranslation: 'Second literal',
          culturalMeaning: 'Second meaning',
          usageContext: 'Second context',
          type: 'IDIOM',
          position: { start: 0, end: 6 },
        },
      ];

      // Open first modal
      act(() => {
        result.current.openModal('translation-1', mockCards1);
      });

      // Open second modal without closing first (replaces content)
      act(() => {
        result.current.openModal('translation-2', mockCards2);
      });

      expect(result.current.state.isOpen).toBe(true);
      expect(result.current.state.translationId).toBe('translation-2');
      expect(result.current.state.culturalCards).toHaveLength(1);
      expect(result.current.state.culturalCards[0].id).toBe('card-2');
    });
  });
});
