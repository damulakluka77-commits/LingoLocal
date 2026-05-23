import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { CulturalContextCard } from '../services/api-client.service';

/**
 * ModalState Interface
 * 
 * Represents the state of the Cultural_Modal in the chat interface.
 * This interface manages modal visibility, associated translation, and cultural content.
 * 
 * Requirements: 5.1, 5.5
 */
export interface ModalState {
  /** Whether the modal is currently open */
  isOpen: boolean;
  /** ID of the translation associated with the modal content, null if modal is closed */
  translationId: string | null;
  /** Array of cultural context cards to display in the modal */
  culturalCards: CulturalContextCard[];
}

/**
 * ModalContext Interface
 * 
 * Provides state management and actions for the Cultural_Modal.
 * This context is consumed by ResultPanel and CulturalModal components.
 */
export interface ModalContextValue {
  /** Current modal state */
  state: ModalState;
  /** Open modal with cultural context for a specific translation */
  openModal: (translationId: string, culturalCards: CulturalContextCard[]) => void;
  /** Close modal and clear state */
  closeModal: () => void;
}

/**
 * Initial modal state
 */
const initialState: ModalState = {
  isOpen: false,
  translationId: null,
  culturalCards: [],
};

/**
 * ModalContext
 * 
 * React context for managing Cultural_Modal state across components.
 * Provides centralized state management for modal interactions.
 */
const ModalContext = createContext<ModalContextValue | undefined>(undefined);

/**
 * ModalProvider Props
 */
export interface ModalProviderProps {
  children: ReactNode;
  /** Optional initial state for testing */
  initialState?: Partial<ModalState>;
}

/**
 * ModalProvider Component
 * 
 * Provides Cultural_Modal state management to child components.
 * Handles opening and closing the modal with associated cultural context.
 * 
 * Requirements: 5.1, 5.5
 * 
 * @example
 * ```tsx
 * <ModalProvider>
 *   <ChatLayout />
 * </ModalProvider>
 * ```
 */
export function ModalProvider({ children, initialState: initialStateProp }: ModalProviderProps) {
  const [state, setState] = useState<ModalState>({
    ...initialState,
    ...initialStateProp,
  });

  /**
   * Open modal with cultural context for a specific translation
   * 
   * @param translationId - ID of the translation
   * @param culturalCards - Array of cultural context cards to display
   */
  const openModal = useCallback((translationId: string, culturalCards: CulturalContextCard[]) => {
    setState({
      isOpen: true,
      translationId,
      culturalCards,
    });
  }, []);

  /**
   * Close modal and reset state
   * Focus management (returning focus to InputPanel) is handled by the CulturalModal component
   */
  const closeModal = useCallback(() => {
    setState(initialState);
  }, []);

  const value: ModalContextValue = {
    state,
    openModal,
    closeModal,
  };

  return <ModalContext.Provider value={value}>{children}</ModalContext.Provider>;
}

/**
 * useModalContext Hook
 * 
 * Custom hook to access Cultural_Modal state and actions.
 * Must be used within a ModalProvider.
 * 
 * @throws Error if used outside of ModalProvider
 * 
 * @example
 * ```tsx
 * function ResultPanel() {
 *   const { openModal } = useModalContext();
 *   
 *   return (
 *     <button onClick={() => openModal(translationId, culturalCards)}>
 *       View Cultural Context
 *     </button>
 *   );
 * }
 * ```
 */
export function useModalContext(): ModalContextValue {
  const context = useContext(ModalContext);
  
  if (context === undefined) {
    throw new Error('useModalContext must be used within a ModalProvider');
  }
  
  return context;
}
