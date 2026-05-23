/**
 * ChatScrollRegion Component
 * 
 * Scrollable area displaying translation results as chat bubbles.
 * Requirements: 4.6
 * 
 * Features:
 * - Scrollable container with flex: 1 and overflow-y: auto
 * - Auto-scroll to bottom when new translations are added
 * - Display loading skeleton during translation
 * - Show empty state when no translations exist yet
 * - Uses standard Tailwind colors (slate-950, slate-800, slate-700, etc.)
 * 
 * Component Props:
 * - translations: Array of Translation objects to display
 * - onCulturalContextClick: Callback when cultural context button is clicked
 */

import { useEffect, useRef } from 'react';
import { EmptyState } from '../EmptyState';
import type { Translation } from '../../services/api-client.service';

/**
 * LoadingSkeleton Component
 * 
 * Displays animated loading state while waiting for translation API response.
 * Matches approximate dimensions of chat bubbles to prevent layout shift.
 */
const LoadingSkeleton: React.FC = () => {
  return (
    <div 
      className="w-full h-max
        border border-border shadow-xl
        bg-foreground/30
        space-y-3 animate-pulse p-4 rounded-lg
      "
      role="status" 
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading translation, please wait"
    >
      <div className="text-center py-4">
        <p className="text-gray-900 font-black">Getting your translation...</p>
      </div>
      
      {/* Original text skeleton */}
      <div className="flex justify-end items-center">
        <div className="
          w-56 bg-muted p-2 space-y-2
          rounded-tl-md rounded-tr-md rounded-br-md
        ">
          <div className="h-4 w-24 rounded bg-foreground/20" />
          <div className="h-4 w-32 rounded bg-foreground/20" />
        </div>
      </div>
      
      {/* Translated text skeleton */}
      <div className="flex justify-start items-center">
        <div className="
          w-60 bg-muted p-2 space-y-2
          rounded-tl-md rounded-tr-md rounded-bl-md
        ">
          <div className="h-4 w-24 rounded bg-foreground/20" />
          <div className="h-4 w-32 rounded bg-foreground/20" />
          {/* seperator */}
          <div className='border-t border-border'/>
          {/* metadata skeleton */}
          <div className='flex justify-between items-center'>
            <div className="h-3 w-16 rounded bg-foreground/20" />
            <div className="h-3 w-16 rounded bg-foreground/20" />                    
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * ChatBubble Component
 * 
 * Displays a single translation as a chat bubble.
 * Uses #2b2d54 background with rounded corners and padding.
 */
interface ChatBubbleProps {
  translation: Translation;
  onCulturalContextClick: (translationId: string) => void;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ translation, onCulturalContextClick }) => {
  console.log(translation);
  return (
    <div
      className={`
        p-4 rounded-lg space-y-3 bg-foreground
      `}
      role="article"
      aria-label={`Translation from ${translation.sourceLanguage} to ${translation.targetLanguage}`}
      aria-describedby={`translation-${translation.id}-content`}
    >
      {/* Original text */}
      <div className="space-y-1" id={`translation-${translation.id}-content`}>
        <div className="text-xs text-gray-400 uppercase tracking-wide" aria-label="Original language" id={`translation-${translation.id}-source-label`}>
          Original ({translation.sourceLanguage})
        </div>
        <div className="text-gray-100" lang={translation.sourceLanguage} aria-labelledby={`translation-${translation.id}-source-label`}>
          {translation.originalText}
        </div>
      </div>

      {/* Translated text */}
      <div className="space-y-1">
        <div className="text-xs text-gray-400 uppercase tracking-wide" aria-label="Target language" id={`translation-${translation.id}-target-label`}>
          Translation ({translation.targetLanguage})
        </div>
        <div className="text-gray-100 font-medium" lang={translation.targetLanguage} aria-labelledby={`translation-${translation.id}-target-label`}>
          {translation.translatedText}
        </div>
      </div>

      {/* Footer with metadata and cultural context button */}
      <div className="flex justify-between items-center pt-2 border-t border-slate-600">
        <div className="text-xs text-gray-400" aria-label={`Translation confidence: ${Math.round(translation.confidence * 100)} percent`}>
          Confidence: {Math.round(translation.confidence * 100)}%
        </div>
        <button
          onClick={() => onCulturalContextClick(translation.id)}
          className="px-3 py-1 text-xs rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 bg-blue-600 hover:bg-blue-700 text-white"
          aria-label="View cultural context for this translation"
          aria-describedby={`cultural-btn-${translation.id}-description`}
          type="button"
        >
          Cultural Context
          <span id={`cultural-btn-${translation.id}-description`} className="sr-only">
            Opens a dialog with cultural insights and context for this translation
          </span>
        </button>
      </div>
    </div>
  );
};

export interface ChatScrollRegionProps {
  translations: Translation[];
  onCulturalContextClick: (translationId: string) => void;
  isLoading?: boolean;
}

/**
 * ChatScrollRegion Component
 * 
 * Main scrollable container for displaying translation history as chat bubbles.
 * Automatically scrolls to bottom when new translations are added.
 * 
 * Requirements: 4.6
 */
export function ChatScrollRegion({ 
  translations, 
  onCulturalContextClick,
  isLoading = false 
}: ChatScrollRegionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new translations are added
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [translations.length]);

  // Show empty state when no translations and not loading
  if (translations.length === 0 && !isLoading) {
    return (
      <div className={`h-full w-full max-w-6xl mx-auto flex items-center`}>
        <EmptyState />
        {/* <LoadingSkeleton /> */}

      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className={`w-full flex-1 overflow-y-auto p-4 flex flex-col gap-4`}
      role="log"
      aria-label="Translation history"
      aria-live="polite"
      aria-atomic="false"
      aria-relevant="additions"
      tabIndex={0}
      aria-describedby="chat-scroll-description"
    >
      <span id="chat-scroll-description" className="sr-only">
        Translation results appear here as you type. New translations are automatically added to the bottom.
      </span>
      {/* Render all translations as chat bubbles */}
      {/* {translations.map((translation) => (
        <ChatBubble
          key={translation.id}
          translation={translation}
          onCulturalContextClick={onCulturalContextClick}
        />
      ))} */}

      {/* Show loading skeleton while translation is in progress */}
      {isLoading && <LoadingSkeleton />}
    </div>
  );
}
