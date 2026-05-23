/**
 * MainChatArea Component
 * 
 * Flexible right column containing the chat interface.
 * Requirements: 1.3, 4.6, 7.1, 7.2, 7.4
 * 
 * Features:
 * - Uses flex: 1 to fill remaining horizontal space
 * - Display: flex with flex-direction: column
 * - Background: slate-950 (standard Tailwind color)
 * - Renders ChatScrollRegion for translation history
 * - Renders InputPanel pinned to bottom
 * - Manages scroll behavior
 * - Handles empty state display
 * - Integrates translation flow with useTranslation hook
 * - Updates history when translation completes
 * - Handles error states (LanguageMatchError, ErrorDisplay)
 */

import { useEffect, useState } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { InputPanel } from './InputPanel';
import { ChatScrollRegion } from './ChatScrollRegion';
import { CulturalModal } from '@/components/CulturalModal';
import { useChatContext } from '@/providers/ChatContext';
import { useModalContext } from '@/providers/ModalContext';
import { useTranslation } from '@/hooks/useTranslation';
import type { Translation, CulturalContextCard } from '@/services/api-client.service';
// import { useOfflineStatus } from '@/hooks';
import { toast } from 'sonner';
// import { Toaster } from '../ui/sonner';


// Extended translation with cultural cards for display
interface TranslationWithContext {
  translation: Translation;
  culturalCards: CulturalContextCard[];
}

export function MainChatArea() {
  const { session, debouncedInputText, setIsLoading, setCurrentTranslation, setError } = useChatContext();
  const { state: modalState, openModal, closeModal } = useModalContext();
  const queryClient = useQueryClient();
  
  // Track completed translations with their cultural context for display in ChatScrollRegion
  const [completedTranslations, setCompletedTranslations] = useState<TranslationWithContext[]>([]);

  // Mutation for adding translation to history with optimistic updates
  // Requirements: 2.6, 7.2 - Real-time history updates within 100ms
  const addToHistoryMutation = useMutation({
    mutationFn: async (newTranslation: TranslationWithContext) => {
      // The translation is already saved by the API, we just need to invalidate the cache
      // This triggers a refetch of the history list in the Sidebar
      return newTranslation;
    },
    // Optimistic update: immediately add translation to cache before server confirmation
    onMutate: async (newTranslation) => {
      // Cancel any outgoing refetches to avoid overwriting our optimistic update
      await queryClient.cancelQueries({ queryKey: ['translationHistory'] });

      // Snapshot the previous value for rollback
      const previousHistory = queryClient.getQueryData(['translationHistory']);

      // Optimistically update the cache
      queryClient.setQueryData(['translationHistory'], (old: any) => {
        if (!old) {
          return {
            translations: [newTranslation.translation],
            count: 1,
          };
        }
        
        // Add new translation to the beginning of the list
        return {
          ...old,
          translations: [newTranslation.translation, ...old.translations],
          count: old.count + 1,
        };
      });

      // Return context with previous value for rollback
      return { previousHistory };
    },
    // On success, invalidate to ensure we have the latest data from server
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['translationHistory'] });
    },
    // On error, rollback to previous state and show error toast
    onError: (error, newTranslation, context) => {
      // Rollback to previous state
      if (context?.previousHistory) {
        queryClient.setQueryData(['translationHistory'], context.previousHistory);
      }

      // Show error toast notification
      toast('Failed to update history',{
        duration: 1500, 
        description: 'Your translation was completed but not added to history. Please refresh to see the latest history.',
      });

      console.error('Failed to update translation history:', error);
    },
  });

  // Check if same language is selected (validation error)
  const isSameLanguage = session.sourceLanguage === session.targetLanguage;
  
  // Determine if translation should be enabled
  const shouldTranslate = 
    debouncedInputText.trim().length > 0 && 
    !isSameLanguage &&
    session.sourceLanguage !== '' &&
    session.targetLanguage !== '';

  // Use translation hook with debounced input
  const {
    translation,
    culturalCards,
    sensitivityAlerts,
    isLoading,
    isError,
    error,
    refetch,
  } = useTranslation({
    text: debouncedInputText,
    sourceLanguage: session.sourceLanguage,
    targetLanguage: session.targetLanguage,
    enabled: shouldTranslate,
  });

  // Sync loading state to ChatContext
  useEffect(() => {
    setIsLoading(isLoading);
  }, [isLoading, setIsLoading]);

  // Sync error state to ChatContext
  useEffect(() => {
    setError(isError ? error : null);
  }, [isError, error, setError]);

  // Sync current translation to ChatContext
  useEffect(() => {
    setCurrentTranslation(translation);
  }, [translation, setCurrentTranslation]);

  // When translation completes, add to completed translations list and update history
  useEffect(() => {
    if (translation && !isLoading && !isError) {
      const translationWithContext = { translation, culturalCards };
      
      // Add to completed translations if not already present
      setCompletedTranslations((prev) => {
        const exists = prev.some((t) => t.translation.id === translation.id);
        if (exists) return prev;
        return [...prev, translationWithContext];
      });

      // Trigger optimistic update to history
      // This ensures the Sidebar history list updates in real-time (within 100ms)
      // Requirements: 2.6, 7.2
      addToHistoryMutation.mutate(translationWithContext);
    }
  }, [translation, culturalCards, isLoading, isError]);

  // Handle cultural context button click
  const handleCulturalContextClick = (translationId: string) => {
    // Find the translation and its cultural cards
    const targetTranslation = completedTranslations.find((t) => t.translation.id === translationId);
    if (targetTranslation && targetTranslation.culturalCards.length > 0) {
      openModal(translationId, targetTranslation.culturalCards);
    }
  };

  return (
    // <div
    //   className={`
    //     w-full rounded-2xl h-full 
    //     grid grid-cols-1 md:grid-cols-2 gap-5
    //   `}
    //   role="main"
    //   aria-label="Translation chat interface"
    //   aria-describedby="main-chat-description"
    // >
    //   <span id="main-chat-description" className={`sr-only`}>
    //     Main translation area. Enter text in the input field below to translate between languages. Translation results will appear above.
    //   </span>
    //   <div className={`p-5 col-auto flex items-center justify-center`}>
    //     <InputPanel />
    //   </div>
    //   <div className={`p-5 col-auto`}>Oreder Two</div>
    //   <div className={`p-5 col-auto`}>
    //     <CulturalModal
    //       open={modalState.isOpen}
    //       onClose={closeModal}
    //       culturalCards={modalState.culturalCards}
    //     />
    //   </div>
    //   {/* ChatScrollRegion - displays completed translations */}
      

    //   {/* InputPanel - pinned to bottom */}

      
    // </div>
    <div 
      className={`
        h-full flex flex-col justify-between items-center gap-10 py-32
      `}
    >
      <ChatScrollRegion
        translations={completedTranslations.map((t) => t.translation)}
        onCulturalContextClick={handleCulturalContextClick}
        isLoading={isLoading}
      />
      <InputPanel />
      <CulturalModal
        open={modalState.isOpen}
        onClose={closeModal}
        culturalCards={modalState.culturalCards}
      />
    </div>
  );
}
