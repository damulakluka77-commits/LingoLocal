/**
 * TranslationHistory Component
 * 
 * Displays a list of recent translations with search, filtering, and favorites support.
 * Handles offline mode by displaying cached data when connectivity is unavailable.
 * 
 * Features:
 * - Display list of recent translations
 * - Search by text content
 * - Filter by language pair
 * - Show favorites section
 * - Handle offline mode with cached data
 * 
 * Requirements: 8.3, 8.4, 8.5, 8.6
 */

import { useState } from 'react';
import { Filter, Heart, Trash2, Loader2, Trash2Icon } from 'lucide-react';
import { Button } from './ui/button';
import { useTranslationHistory } from '../hooks/useTranslationHistory';
import { useDeleteTranslation } from '../hooks/useDeleteTranslation';
// import { useOfflineStatus } from '../hooks/useOfflineStatus';
import type { Translation } from '../services/api-client.service';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { Popover } from '@radix-ui/react-popover';
import { PopoverContent, PopoverTrigger } from './ui/popover';

interface TranslationHistoryProps {
  onSelectTranslation?: (translation: Translation) => void;
  onToggleFavorite?: (translationId: string, isFavorite: boolean) => void;
  searchQuery?: string;
  languageFilter?: { source?: string; target?: string };
  limitToRecent?: number;
  onTranslationClick?: (translation: Translation) => void;
  simplified?: boolean;
  isCollapsed?: boolean;
}

export const TranslationHistory: React.FC<TranslationHistoryProps> = ({
  onSelectTranslation,
  onToggleFavorite,
  searchQuery: externalSearchQuery,
  languageFilter: externalLanguageFilter,
  limitToRecent,
  onTranslationClick,
  simplified = false,
  isCollapsed = false,
}) => {
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // const { isOnline } = useOfflineStatus();
  const { deleteTranslation, isDeleting } = useDeleteTranslation();

  
  // Use external props if provided, otherwise use internal state
  const searchQuery = externalSearchQuery ?? internalSearchQuery;
  const languageFilter = externalLanguageFilter ?? {
    source: sourceLanguage || undefined,
    target: targetLanguage || undefined,
  };

  const {
    translations,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
  } = useTranslationHistory({
    limit: 50,
    searchQuery: searchQuery || undefined,
    languageFilter,
    enabled: true,
  });

  const handleClearFilters = () => {
    setInternalSearchQuery('');
    setSourceLanguage('');
    setTargetLanguage('');
    setShowFavoritesOnly(false);
  };

  const handleToggleFavorite = (translationId: string) => {
    setFavorites((prev) => {
      const newSet = new Set(prev);
      const isFavorite = newSet.has(translationId);
      if (isFavorite) {
        newSet.delete(translationId);
      } else {
        newSet.add(translationId);
      }
      onToggleFavorite?.(translationId, !isFavorite);
      return newSet;
    });
  };

  const handleDelete = async (translationId: string) => {
    try {
        await deleteTranslation(translationId);
      } catch (error) {
        console.error('Failed to delete translation:', error);
        // Error is already handled by the mutation hook
      }
  };

  // Filter translations for favorites if enabled
  const displayedTranslations = showFavoritesOnly
    ? translations.filter((t) => favorites.has(t.id))
    : translations;

  // Apply limitToRecent slice if prop is provided
  const finalTranslations = limitToRecent
    ? displayedTranslations.slice(0, limitToRecent)
    : displayedTranslations;

  return (
    <div className="w-full space-y-5" role="region" aria-labelledby="history-heading">
      <div>
        <div className={`flex items-center ${!isCollapsed ? 'justify-between' : 'justify-center'}`}>
          {!isCollapsed && (
            <h3 id="history-heading" className='font-mono text-lg'>Translation History</h3>
          )}

          {/* Filters */}
          <div className="flex items-center gap-2" role="group" aria-label="History controls">
            <Popover>
              <PopoverTrigger
                type='button'
                className='cursor-pointer'
                onClick={() => setShowFilters(!showFilters)}
                aria-label="Filter translation history"
                aria-expanded={showFilters}
                aria-controls="history-filters"
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent className='border-0 w-full max-w-80 bg-zinc-50' align='start' sideOffset={8}>
                <div id="history-filters" className="z-10 mt-4 space-y-3 rounded-md" role="group" aria-label="Translation filters">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="filter-source-language" className="text-xs font-medium text-muted-foreground block mb-1">
                        Source Language
                      </label>
                      <input
                        id="filter-source-language"
                        type="text"
                        placeholder="e.g., en"
                        value={externalLanguageFilter?.source ?? sourceLanguage}
                        onChange={(e) => setSourceLanguage(e.target.value)}
                        disabled={!!externalLanguageFilter}
                        className={`
                          w-full px-3 py-2 border 
                          rounded-md text-sm
                          focus:border-0 focus-visible:border-0 focus-within:border-0 
                          focus:outline-none focus:ring-2 focus:ring-indigo-500
                        `}
                        aria-label="Filter by source language"
                      />
                    </div>
                    <div>
                      <label htmlFor="filter-target-language" className="text-xs font-medium text-muted-foreground block mb-1">
                        Target Language
                      </label>
                      <input
                        id="filter-target-language"
                        type="text"
                        placeholder="e.g., es"
                        value={externalLanguageFilter?.target ?? targetLanguage}
                        onChange={(e) => setTargetLanguage(e.target.value)}
                        disabled={!!externalLanguageFilter}
                        className={`
                          w-full px-3 py-2 border 
                          rounded-md text-sm
                          focus:border-0 focus-visible:border-0 focus-within:border-0 
                          focus:outline-none focus:ring-2 focus:ring-indigo-500
                        `}
                        aria-label="Filter by target language"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        id="show-favorites-only"
                        type="checkbox"
                        checked={showFavoritesOnly}
                        onChange={(e) => setShowFavoritesOnly(e.target.checked)}
                        className="rounded border-gray-300 text-primary focus:ring-primary"
                        aria-label="Show only favorite translations"
                      />
                      <span className="text-sm">Show favorites only</span>
                    </label>
                    <button
                      type='button'
                      className='p-1 border-2 border-indigo-400 cursor-pointer rounded-sm'
                      onClick={handleClearFilters}
                      aria-label="Clear all filters"
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      <div>
        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-8" role="status" aria-live="polite">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
            <span className="ml-2 text-sm text-muted-foreground">Loading translations...</span>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="text-center py-8" role="alert" aria-live="assertive">
            <p className="text-sm text-destructive mb-2">Failed to load translation history</p>
            <p className="text-xs text-muted-foreground mb-4">{error?.message}</p>
            <Button variant="outline" size="sm" onClick={() => refetch()} aria-label="Retry loading translation history">
              Try Again
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && finalTranslations.length === 0 && (
          <div className="text-center py-8" role="status" aria-live="polite">
            <p className="text-sm text-muted-foreground">
              {showFavoritesOnly
                ? 'No favorite translations yet'
                : searchQuery || sourceLanguage || targetLanguage
                ? 'No translations found matching your filters'
                : 'No translation history yet'}
            </p>
          </div>
        )}

        {/* Translation List */}
        {!isLoading && !isError && finalTranslations.length > 0 && (
          <div className="space-y-3 font-mono" role="list" aria-label="Translation history items">
            {finalTranslations.map((translation) => {
              const isFavorite = favorites.has(translation.id);
              
              const handleClick = () => {
                onTranslationClick?.(translation);
                onSelectTranslation?.(translation);
              };

              const handleKeyDown = (e: React.KeyboardEvent) => {
                if (e.key === 'Enter') {
                  handleClick();
                }
              };

              // Simplified display mode
              if (simplified) {
                return (
                  <div
                    key={translation.id}
                    className="flex items-center justify-between gap-2 p-2 cursor-pointer rounded-lg border border-transparent hover:border-white/40 transition-colors"
                    tabIndex={0}
                    role="button"
                    aria-label={`Translation: ${translation.translatedText}`}
                  >
                    <button
                      className={`flex-1 text-left text-sm md:text-lg cursor-pointer ${isCollapsed ? 'truncate' : ''}`}
                      onClick={handleClick}
                    onKeyDown={handleKeyDown}
                      aria-label={`View translation details: ${translation.translatedText}`}
                    >
                      {translation.translatedText}
                    </button>
                    {!isCollapsed && (
                      <div className="flex items-center gap-x-5 shrink-0" role="group" aria-label="Translation actions">
                        <button
                          type="button"
                          className="h-full w-full cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(translation.id);
                          }}
                          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                          aria-pressed={isFavorite}
                        >
                          <Heart
                            className={`h-5 w-5 ${
                              isFavorite ? 'fill-indigo-500 text-indigo-500' : 'text-gray-400'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        <div className='flex items-center justify-center'>
                          {isDeleting ? (
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" aria-hidden="true" />
                          ) : (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <button type='button' className='cursor-pointer'>
                                  <Trash2 className='h-5 w-5 text-gray-400 hover:text-destructive' aria-hidden='true'/>
                                </button>
                              </AlertDialogTrigger>
                              <AlertDialogContent size="sm">
                                <AlertDialogHeader>
                                  <AlertDialogMedia className="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive">
                                    <Trash2Icon />
                                  </AlertDialogMedia>
                                  <AlertDialogTitle>Delete chat?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will permanently delete this chat conversation. View{" "}
                                    <a href="#">Settings</a> delete any memories saved during this chat.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className='bg-zinc-600/50 hover:bg-zinc-600/50 cursor-pointer'>Cancel</AlertDialogCancel>
                                  <AlertDialogAction variant="destructive" className='cursor-pointer!'>
                                    <button 
                                      type='button' 
                                      className='cursor-pointer' 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(translation.id);
                                      }}
                                      disabled={isDeleting}
                                      aria-label='Delete translation'
                                    >
                                      Delete
                                    </button>
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>

                          // className="h-full w-full cursor-pointer"
                          // onClick={(e) => {
                          //   e.stopPropagation();
                          //   handleDelete(translation.id);
                          // }}
                          // disabled={isDeleting}
                          // aria-label="Delete translation"
                            // <Trash2 className="h-5 w-5 text-gray-400 hover:text-destructive" aria-hidden="true" />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              // Full display mode
              return (
                <div
                  key={translation.id}
                  className={`
                    border border-border hover:bg-primary/5
                    hover:border-0 hover:shadow-xs 
                    rounded-lg p-4 transition-colors cursor-pointer
                  `}
                  onClick={handleClick}
                  onKeyDown={handleKeyDown}
                  tabIndex={0}
                  role="button"
                  aria-label={`Translation from ${translation.sourceLanguage} to ${translation.targetLanguage}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium px-2 py-1 rounded bg-primary/10 text-primary" aria-label={`Translation from ${translation.sourceLanguage} to ${translation.targetLanguage}`}>
                          {translation.sourceLanguage.toUpperCase()} → {translation.targetLanguage.toUpperCase()}
                        </span>
                        <span className="text-xs text-muted-foreground" aria-label={`Translated on ${new Date(translation.timestamp).toLocaleDateString()}`}>
                          {new Date(translation.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium line-clamp-1" lang={translation.sourceLanguage}>
                        {translation.originalText}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-1 mt-1" lang={translation.targetLanguage}>
                        {translation.translatedText}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 ml-2" role="group" aria-label="Translation actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(translation.id);
                        }}
                        aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                        aria-pressed={isFavorite}
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-400'
                          }`}
                          aria-hidden="true"
                        />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(translation.id);
                        }}
                        disabled={isDeleting}
                        aria-label="Delete translation"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-4 w-4 animate-spin text-gray-400" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-gray-400 hover:text-destructive" aria-hidden="true" />
                        )}
                      </Button>
                      
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Load More Button */}
        {hasNextPage && !isLoading && (
          <div className="mt-4 text-center">
            <Button
              variant="outline"
              onClick={() => {
                // This would need to be implemented with pagination support
                // For now, just refetch
                refetch();
              }}
              aria-label="Load more translations"
            >
              Load More
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
