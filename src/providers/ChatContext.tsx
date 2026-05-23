import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import type { Translation } from '../services/api-client.service';

/**
 * ChatSession Interface
 * 
 * Represents the current translation session state in the chat interface.
 * This interface manages all state related to a single translation interaction.
 * 
 * Requirements: 7.1, 7.4
 */
export interface ChatSession {
  /** Current input text from the user */
  inputText: string;
  /** Source language code (e.g., 'en', 'ha', 'yo', 'ig', 'pcm') */
  sourceLanguage: string;
  /** Target language code (e.g., 'en', 'ha', 'yo', 'ig', 'pcm') */
  targetLanguage: string;
  /** Loading state during translation API call */
  isLoading: boolean;
  /** Current translation result, null if no translation yet */
  currentTranslation: Translation | null;
  /** Error state, null if no error */
  error: Error | null;
}

/**
 * ChatContext Interface
 * 
 * Provides state management and actions for the chat session.
 * This context is consumed by InputPanel, ChatScrollRegion, and ResultPanel components.
 */
export interface ChatContextValue {
  /** Current chat session state */
  session: ChatSession;
  /** Debounced input text (400ms delay) to prevent excessive API calls */
  debouncedInputText: string;
  /** Update input text */
  setInputText: (text: string) => void;
  /** Update source language */
  setSourceLanguage: (language: string) => void;
  /** Update target language */
  setTargetLanguage: (language: string) => void;
  /** Update loading state */
  setIsLoading: (loading: boolean) => void;
  /** Update current translation */
  setCurrentTranslation: (translation: Translation | null) => void;
  /** Update error state */
  setError: (error: Error | null) => void;
  /** Reset session to initial state */
  resetSession: () => void;
}

/**
 * Initial chat session state
 */
const initialSession: ChatSession = {
  inputText: '',
  sourceLanguage: 'en',
  targetLanguage: 'ha',
  isLoading: false,
  currentTranslation: null,
  error: null,
};

/**
 * ChatContext
 * 
 * React context for managing translation session state across components.
 * Provides centralized state management for the chat interface.
 */
const ChatContext = createContext<ChatContextValue | undefined>(undefined);

/**
 * ChatProvider Props
 */
export interface ChatProviderProps {
  children: ReactNode;
  /** Optional initial session state for testing */
  initialState?: Partial<ChatSession>;
}

/**
 * ChatProvider Component
 * 
 * Provides chat session state management to child components.
 * Implements debounced input handling (400ms) to prevent excessive API calls.
 * 
 * Requirements: 7.1, 7.4
 * 
 * @example
 * ```tsx
 * <ChatProvider>
 *   <ChatLayout />
 * </ChatProvider>
 * ```
 */
export function ChatProvider({ children, initialState }: ChatProviderProps) {
  const [session, setSession] = useState<ChatSession>({
    ...initialSession,
    ...initialState,
  });

  // Debounce input text with 400ms delay to prevent excessive API calls
  const debouncedInputText = useDebounce(session.inputText, 400);

  // State update handlers
  const setInputText = useCallback((text: string) => {
    setSession((prev) => ({ ...prev, inputText: text }));
  }, []);

  const setSourceLanguage = useCallback((language: string) => {
    setSession((prev) => ({ ...prev, sourceLanguage: language }));
  }, []);

  const setTargetLanguage = useCallback((language: string) => {
    setSession((prev) => ({ ...prev, targetLanguage: language }));
  }, []);

  const setIsLoading = useCallback((loading: boolean) => {
    setSession((prev) => ({ ...prev, isLoading: loading }));
  }, []);

  const setCurrentTranslation = useCallback((translation: Translation | null) => {
    setSession((prev) => ({ ...prev, currentTranslation: translation }));
  }, []);

  const setError = useCallback((error: Error | null) => {
    setSession((prev) => ({ ...prev, error: error }));
  }, []);

  const resetSession = useCallback(() => {
    setSession(initialSession);
  }, []);

  const value: ChatContextValue = {
    session,
    debouncedInputText,
    setInputText,
    setSourceLanguage,
    setTargetLanguage,
    setIsLoading,
    setCurrentTranslation,
    setError,
    resetSession,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

/**
 * useChatContext Hook
 * 
 * Custom hook to access chat session state and actions.
 * Must be used within a ChatProvider.
 * 
 * @throws Error if used outside of ChatProvider
 * 
 * @example
 * ```tsx
 * function InputPanel() {
 *   const { session, debouncedInputText, setInputText } = useChatContext();
 *   
 *   return (
 *     <textarea
 *       value={session.inputText}
 *       onChange={(e) => setInputText(e.target.value)}
 *     />
 *   );
 * }
 * ```
 */
export function useChatContext(): ChatContextValue {
  const context = useContext(ChatContext);
  
  if (context === undefined) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  
  return context;
}
