/**
 * InputPanel Component
 * 
 * Bottom-pinned input area for translation requests.
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
 * 
 * Features:
 * - Sticky bottom positioning with max-width 800px
 * - Auto-expanding textarea with slate-800 background
 * - SpeechInput button on left side with blue-600 background
 * - Language selectors on right side
 * - Input validation (same language check)
 * - Connected to ChatContext for state management
 * - Debounced input handling (400ms)
 */

import { useCallback, useEffect, useRef } from 'react';
import { RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SpeechInput, type SpeechError } from '@/components/SpeechInput';
import { useChatContext } from '@/providers/ChatContext';
import { useToast } from '@/hooks/useToast';
import { useBreakpoint } from '@/hooks/useBreakpoint';

// Nigerian languages only - filtered for Nigerian-centric user experience
const NIGERIAN_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ha', name: 'Hausa' },
  { code: 'yo', name: 'Yoruba' },
  { code: 'ig', name: 'Igbo' },
  { code: 'pcm', name: 'Nigerian Pidgin' },
] as const;

/**
 * InputPanel Component
 * 
 * Provides the main input interface for translation requests.
 * Positioned at the bottom of MainChatArea with sticky positioning.
 * 
 * Layout:
 * - Full-width auto-expanding textarea
 * - Bottom row: SpeechInput button (left) + Language selectors (right)
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
 */
export function InputPanel() {
  const { session, setInputText, setSourceLanguage, setTargetLanguage } = useChatContext();
  const { toast } = useToast();
  const { isMobile } = useBreakpoint();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-expand textarea based on content
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = '60px';
    
    // Set height to scrollHeight (content height)
    // Max height is 200px (approximately 8 lines)
    const newHeight = Math.min(Math.max(textarea.scrollHeight, 50), 600);
    textarea.style.height = `${newHeight}px`;
  }, []);

  // Adjust height when input text changes
  useEffect(() => {
    adjustTextareaHeight();
  }, [session.inputText, adjustTextareaHeight]);

  // Handle speech transcript from SpeechInput component
  const handleSpeechTranscript = useCallback(
    (text: string) => {
      setInputText(text);
      toast({
        title: 'Speech recognized',
        description: 'Your speech has been converted to text.',
      });
    },
    [setInputText, toast]
  );

  // Handle speech errors from SpeechInput component
  const handleSpeechError = useCallback(
    (error: SpeechError) => {
      toast({
        title: 'Speech input error',
        description: error.message,
        variant: 'destructive',
      });
    },
    [toast]
  );

  // Handle textarea input change
  const handleTextChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInputText(e.target.value);
    },
    [setInputText]
  );

  // Handle language swap
  const handleSwapLanguages = useCallback(() => {
    const currentSource = session.sourceLanguage;
    const currentTarget = session.targetLanguage;
    
    setSourceLanguage(currentTarget);
    setTargetLanguage(currentSource);
  }, [session.sourceLanguage, session.targetLanguage, setSourceLanguage, setTargetLanguage]);

  // Validate same language selection
  const isSameLanguage = session.sourceLanguage === session.targetLanguage;

  return (
    <div className={`w-full max-w-6xl mx-auto h-fit flex items-center gap-5`}>
      <div className={`w-full flex items-center justify-center`}>
        <label htmlFor="translationInput" className={`sr-only`}>Input text to get translation</label>
        <textarea
           ref={textareaRef}
           id="translation-input"
           value={session.inputText}
           onChange={handleTextChange}
           placeholder="Enter text to translate..."
           className={`
             w-full max-h-[600px] min-h-[50px] h-3 
             flex items-center justify-center px-4 py-3 
             rounded-lg bg-white/80 dark:bg-black  shadow text-base 
             text-black dark:text-white placeholder:text-gray-400
             focus:ring-0 focus-within:ring-0 focus-visible:ring-0
             focus:outline-0 focus-within:outline-0 focus-visible:outline-0 
             resize-none overflow-y-auto
           `}
           maxLength={5000}
           aria-label="Text to translate"
           aria-describedby={isSameLanguage ? 'language-match-error' : 'translation-input-description'}
           aria-invalid={isSameLanguage}
           aria-required="true"
            // Keyboard hint for users
           title="Press Ctrl+/ (or Cmd+/) to focus this input from anywhere"
        />
        <span id="translation-input-description" className="sr-only">
          Enter the text you want to translate. Maximum 5000 characters.
        </span>

        {/* Same language validation error */}
        {isSameLanguage && session.inputText.trim() && (
          <div
            id="language-match-error"
            className="mt-2 text-sm text-red-400"
            role="alert"
            aria-live="polite"
          >
            Source and target languages must be different
          </div>
        )}
      </div>
      <SpeechInput 
        onTranscript={handleSpeechTranscript}
        onError={handleSpeechError}
        language={session.sourceLanguage}
        isEnabled={!session.isLoading}
        compact={!isMobile}
      />
      <div className={`h-full flex items-center justify-center gap-5`}>
        <div className={`h-full px-2 bg-white/80 dark:bg-black/80 border border-border flex flex-col justify-center rounded-lg shadow`}>
          <label htmlFor="source-language" className={`block text-xs font-medium text-gray-500 dark:text-gray-300`}>
            <span>From</span>
            <select
              id="source-language"
              value={session.sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
              className={`
                border-0 dark:bg-black/80 cursor-pointer
                focus:border-0 focus-within:border-0 focus-visible:border-0
                focus:outline-none focus-within:outline-none focus-visible:outline-none
                focus:ring-0 focus-within:ring-0 focus-visible:ring-0
              `}
              aria-label="Select source language"
              aria-required="true"
              aria-busy={session.isLoading}
              disabled={session.isLoading}
            >
              {NIGERIAN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={`h-full`}>
          <Button
            variant="outline"
            onClick={handleSwapLanguages}
            className={`h-full cursor-pointer`}
            aria-label="Swap source and target languages"
            aria-describedby="swap-languages-description"
            type="button"
            disabled={session.isLoading}
          >
            <RefreshCcw aria-hidden="true" />
            <span id="swap-languages-description" className="sr-only">
              Swaps the source and target language selections
            </span>
          </Button>
        </div>
        <div className={`h-full px-2 bg-white/80 dark:bg-black/80 border border-border flex flex-col justify-center rounded-lg shadow`}>
          <label htmlFor="target-language" className={`block text-xs font-medium text-gray-500 dark:text-gray-300`}>
            <span>To</span>
            <select
              id="target-language"
              value={session.targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className={`
                border-0 dark:bg-black/80 cursor-pointer
                focus:border-0 focus-within:border-0 focus-visible:border-0
                focus:outline-none focus-within:outline-none focus-visible:outline-none
                focus:ring-0 focus-within:ring-0 focus-visible:ring-0
              `}
              aria-label="Select target language"
              aria-required="true"
              aria-busy={session.isLoading}
              disabled={session.isLoading}
            >
              {NIGERIAN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
    // <div
    //   className={`w-full max-w-6xl mx-auto border`}
    //   role="form"
    //   aria-label="Translation input form"
    // >
    //   {/* Textarea - full width, auto-expanding */}
    //   <div className={``}>
    //     <label htmlFor="translation-input" className="sr-only">
    //       Enter text to translate
    //     </label>
    //     <textarea
    //       ref={textareaRef}
    //       id="translation-input"
    //       value={session.inputText}
    //       onChange={handleTextChange}
    //       placeholder="Enter text to translate..."
    //       className={`
    //         w-full min-h-[60px] px-4 py-3 
    //         rounded-lg border-0 text-base 
    //         text-black dark:text-white placeholder:text-gray-400
    //         focus:border-0 focus-within:border-0 focus-visible:border-0
    //         focus:ring-0 focus-within:ring-0 focus-visible:ring-0
    //         focus:outline-0 focus-within:outline-0 focus-visible:outline-0 
    //         resize overflow-y-auto
    //       `}
    //       maxLength={5000}
    //       aria-label="Text to translate"
    //       aria-describedby={isSameLanguage ? 'language-match-error' : 'translation-input-description'}
    //       aria-invalid={isSameLanguage}
    //       aria-required="true"
    //       // Keyboard hint for users
    //       title="Press Ctrl+/ (or Cmd+/) to focus this input from anywhere"
    //     />
    //     <span id="translation-input-description" className="sr-only">
    //       Enter the text you want to translate. Maximum 5000 characters.
    //     </span>
        
    
    //   </div>

    //   {/* Bottom row: SpeechInput button + Language selectors */}
    //   {/* Mobile: Stack vertically, Desktop: Horizontal layout */}
    //   <div className={`flex ${isMobile ? 'flex-col' : 'items-end'} gap-3`}>
    //     {/* SpeechInput component - left side on desktop, top on mobile */}
    //     <div className={`shrink-0 ${isMobile ? 'w-full' : ''}`}>
    //       <SpeechInput
    //         onTranscript={handleSpeechTranscript}
    //         onError={handleSpeechError}
    //         language={session.sourceLanguage}
    //         isEnabled={!session.isLoading}
    //         compact={!isMobile}
    //       />
    //     </div>

    //     {/* Spacer to push language selectors to the right on desktop */}
    //     {!isMobile && <div className="flex-1" />}

    //     {/* Language selectors - right side on desktop, bottom on mobile */}
    //     <div className={`flex items-end gap-2 ${isMobile ? 'w-full' : ''}`} role="group" aria-label="Language selection">
    //       {/* Source language selector */}
    //       <div className={isMobile ? 'flex-1' : 'w-32'}>
    
    //       </div>

    //       {/* Swap languages button - minimum 44x44px touch target */}
    

    //       {/* Target language selector */}
    
    //     </div>
    //   </div>
    // </div>
  );
}
