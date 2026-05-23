/**
 * Integration Tests for Sidebar with TranslationHistory
 * Task 12.1: Test HistoryPage functionality in Sidebar
 * 
 * This test suite verifies that all HistoryPage functionality has been
 * successfully migrated to the Sidebar component:
 * - Search functionality works
 * - Filter functionality works
 * - View details functionality works
 * 
 * Requirements: 8.1, 8.4
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '../../test/test-utils';
import { Sidebar } from './Sidebar';
import { TranslationHistory } from '../TranslationHistory';
import type { Translation } from '../../services/api-client.service';

// Mock hooks
vi.mock('../../hooks/useTranslationHistory', () => ({
  useTranslationHistory: vi.fn(),
}));

vi.mock('../../hooks/useOfflineStatus', () => ({
  useOfflineStatus: vi.fn(),
}));

vi.mock('../../hooks/useDeleteTranslation', () => ({
  useDeleteTranslation: vi.fn(),
}));

import { useTranslationHistory } from '../../hooks/useTranslationHistory';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useDeleteTranslation } from '../../hooks/useDeleteTranslation';

const mockTranslations: Translation[] = [
  {
    id: '1',
    originalText: 'Hello world',
    translatedText: 'Hola mundo',
    sourceLanguage: 'en',
    targetLanguage: 'es',
    timestamp: Date.now() - 1000,
    confidence: 0.95,
  },
  {
    id: '2',
    originalText: 'Good morning',
    translatedText: 'Buenos días',
    sourceLanguage: 'en',
    targetLanguage: 'es',
    timestamp: Date.now() - 2000,
    confidence: 0.92,
  },
  {
    id: '3',
    originalText: 'Thank you',
    translatedText: 'Gracias',
    sourceLanguage: 'en',
    targetLanguage: 'es',
    timestamp: Date.now() - 3000,
    confidence: 0.98,
  },
  {
    id: '4',
    originalText: 'Goodbye',
    translatedText: 'Au revoir',
    sourceLanguage: 'en',
    targetLanguage: 'fr',
    timestamp: Date.now() - 4000,
    confidence: 0.96,
  },
];

describe('Sidebar Integration - HistoryPage Functionality', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementations
    vi.mocked(useOfflineStatus).mockReturnValue({
      isOnline: true,
      queuedRequests: [],
      syncQueue: vi.fn(),
    });

    vi.mocked(useDeleteTranslation).mockReturnValue({
      deleteTranslation: vi.fn().mockResolvedValue(undefined),
      isDeleting: false,
    });

    vi.mocked(useTranslationHistory).mockReturnValue({
      translations: mockTranslations,
      lastEvaluatedKey: undefined,
      count: 4,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      hasNextPage: false,
    });
  });

  describe('Search Functionality (Requirement 8.1)', () => {
    it('should render search input in Sidebar', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const searchInput = screen.getByPlaceholderText('Search translations...');
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toBeVisible();
    });

    it('should allow typing in search input', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const searchInput = screen.getByPlaceholderText('Search translations...');
      fireEvent.change(searchInput, { target: { value: 'hello' } });

      await waitFor(() => {
        expect(searchInput).toHaveValue('hello');
      });
    });

    it('should display all translations when search is empty', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      expect(screen.getByText('Hello world')).toBeInTheDocument();
      expect(screen.getByText('Good morning')).toBeInTheDocument();
      expect(screen.getByText('Thank you')).toBeInTheDocument();
      expect(screen.getByText('Goodbye')).toBeInTheDocument();
    });

    it('should handle search submission', async () => {
      const mockRefetch = vi.fn();
      vi.mocked(useTranslationHistory).mockReturnValue({
        translations: mockTranslations,
        lastEvaluatedKey: undefined,
        count: 4,
        isLoading: false,
        isError: false,
        error: null,
        refetch: mockRefetch,
        hasNextPage: false,
      });

      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const searchInput = screen.getByPlaceholderText('Search translations...');
      fireEvent.change(searchInput, { target: { value: 'hello' } });
      
      // Submit the form
      const form = searchInput.closest('form');
      expect(form).toBeInTheDocument();
      fireEvent.submit(form!);

      await waitFor(() => {
        expect(mockRefetch).toHaveBeenCalled();
      });
    });

    it('should preserve search functionality when integrated in Sidebar', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Verify search is accessible and functional
      const searchInput = screen.getByPlaceholderText('Search translations...');
      expect(searchInput).not.toBeDisabled();
      
      fireEvent.change(searchInput, { target: { value: 'world' } });
      
      await waitFor(() => {
        expect(searchInput).toHaveValue('world');
      });
    });
  });

  describe('Filter Functionality (Requirement 8.1)', () => {
    it('should render filter toggle button in Sidebar', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const filterButton = screen.getByLabelText('Toggle filters');
      expect(filterButton).toBeInTheDocument();
      expect(filterButton).toBeVisible();
    });

    it('should toggle filter panel when filter button is clicked', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const filterButton = screen.getByLabelText('Toggle filters');
      
      // Initially, filter panel should not be visible
      expect(screen.queryByText('Source Language')).not.toBeInTheDocument();
      
      // Click to open filters
      fireEvent.click(filterButton);
      
      await waitFor(() => {
        expect(screen.getByText('Source Language')).toBeInTheDocument();
        expect(screen.getByText('Target Language')).toBeInTheDocument();
      });
    });

    it('should allow filtering by source language', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Open filters
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Source Language')).toBeInTheDocument();
      });

      // Set source language filter
      const sourceInput = screen.getByPlaceholderText('e.g., en');
      fireEvent.change(sourceInput, { target: { value: 'en' } });

      await waitFor(() => {
        expect(sourceInput).toHaveValue('en');
      });
    });

    it('should allow filtering by target language', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Open filters
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Target Language')).toBeInTheDocument();
      });

      // Set target language filter
      const targetInput = screen.getByPlaceholderText('e.g., es');
      fireEvent.change(targetInput, { target: { value: 'es' } });

      await waitFor(() => {
        expect(targetInput).toHaveValue('es');
      });
    });

    it('should allow filtering by both source and target languages', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Open filters
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Source Language')).toBeInTheDocument();
      });

      // Set both filters
      const sourceInput = screen.getByPlaceholderText('e.g., en');
      const targetInput = screen.getByPlaceholderText('e.g., es');
      
      fireEvent.change(sourceInput, { target: { value: 'en' } });
      fireEvent.change(targetInput, { target: { value: 'es' } });

      await waitFor(() => {
        expect(sourceInput).toHaveValue('en');
        expect(targetInput).toHaveValue('es');
      });
    });

    it('should display favorites filter checkbox', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Open filters
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Show favorites only')).toBeInTheDocument();
      });
    });

    it('should allow toggling favorites filter', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Open filters
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Show favorites only')).toBeInTheDocument();
      });

      // Toggle favorites filter
      const favoritesCheckbox = screen.getByText('Show favorites only').previousSibling as HTMLInputElement;
      expect(favoritesCheckbox).not.toBeChecked();
      
      fireEvent.click(favoritesCheckbox);
      
      await waitFor(() => {
        expect(favoritesCheckbox).toBeChecked();
      });
    });

    it('should provide clear filters button', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Open filters
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Clear Filters')).toBeInTheDocument();
      });
    });

    it('should clear all filters when clear button is clicked', async () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Open filters
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);

      await waitFor(() => {
        expect(screen.getByText('Source Language')).toBeInTheDocument();
      });

      // Set some filters
      const searchInput = screen.getByPlaceholderText('Search translations...');
      const sourceInput = screen.getByPlaceholderText('e.g., en');
      const targetInput = screen.getByPlaceholderText('e.g., es');
      
      fireEvent.change(searchInput, { target: { value: 'hello' } });
      fireEvent.change(sourceInput, { target: { value: 'en' } });
      fireEvent.change(targetInput, { target: { value: 'es' } });

      // Clear filters
      const clearButton = screen.getByText('Clear Filters');
      fireEvent.click(clearButton);

      await waitFor(() => {
        expect(searchInput).toHaveValue('');
        expect(sourceInput).toHaveValue('');
        expect(targetInput).toHaveValue('');
      });
    });
  });

  describe('View Details Functionality (Requirement 8.1)', () => {
    it('should display translation details in Sidebar', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Verify all translation details are visible
      expect(screen.getByText('Hello world')).toBeInTheDocument();
      expect(screen.getByText('Hola mundo')).toBeInTheDocument();
      expect(screen.getByText('Good morning')).toBeInTheDocument();
      expect(screen.getByText('Buenos días')).toBeInTheDocument();
    });

    it('should display language pairs for each translation', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Check for language pair badges
      const languageBadges = screen.getAllByText(/EN → ES|EN → FR/);
      expect(languageBadges.length).toBeGreaterThan(0);
    });

    it('should display timestamps for each translation', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Verify timestamps are displayed (formatted as dates)
      const today = new Date().toLocaleDateString();
      const timestamps = screen.getAllByText(today);
      expect(timestamps.length).toBeGreaterThan(0);
    });

    it('should allow clicking on translation to view details', async () => {
      const mockSelectTranslation = vi.fn();
      
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory onSelectTranslation={mockSelectTranslation} />
        </Sidebar>
      );

      // Find and click on a translation
      const translationCard = screen.getByText('Hello world').closest('div[class*="cursor-pointer"]');
      expect(translationCard).toBeInTheDocument();
      
      fireEvent.click(translationCard!);

      await waitFor(() => {
        expect(mockSelectTranslation).toHaveBeenCalledWith(mockTranslations[0]);
      });
    });

    it('should display favorite button for each translation', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const favoriteButtons = screen.getAllByLabelText(/Add to favorites|Remove from favorites/);
      expect(favoriteButtons.length).toBe(mockTranslations.length);
    });

    it('should display delete button for each translation', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const deleteButtons = screen.getAllByLabelText('Delete translation');
      expect(deleteButtons.length).toBe(mockTranslations.length);
    });

    it('should allow toggling favorite status', async () => {
      const mockToggleFavorite = vi.fn();
      
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory onToggleFavorite={mockToggleFavorite} />
        </Sidebar>
      );

      const favoriteButtons = screen.getAllByLabelText('Add to favorites');
      fireEvent.click(favoriteButtons[0]);

      await waitFor(() => {
        expect(mockToggleFavorite).toHaveBeenCalledWith('1', true);
      });
    });

    it('should show translation details in scrollable area', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      // Verify the sidebar has overflow-y-auto for scrolling
      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveClass('overflow-y-auto');
    });
  });

  describe('Integration with Sidebar Layout (Requirement 8.4)', () => {
    it('should render TranslationHistory within Sidebar container', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const sidebar = screen.getByLabelText('Sidebar');
      const historyTitle = screen.getByText('Translation History');
      
      expect(sidebar).toBeInTheDocument();
      expect(historyTitle).toBeInTheDocument();
      expect(sidebar).toContainElement(historyTitle);
    });

    it('should apply correct Sidebar styling to TranslationHistory', () => {
      const { container } = render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      const sidebar = container.querySelector('aside');
      expect(sidebar).toHaveStyle({ backgroundColor: '#2b2d54' });
      expect(sidebar).toHaveStyle({ borderRight: '1px solid #4c4f94' });
    });

    it('should hide TranslationHistory when Sidebar is collapsed', () => {
      render(
        <Sidebar isCollapsed={true}>
          <TranslationHistory />
        </Sidebar>
      );

      expect(screen.queryByText('Translation History')).not.toBeInTheDocument();
    });

    it('should show TranslationHistory when Sidebar is expanded', () => {
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      expect(screen.getByText('Translation History')).toBeInTheDocument();
    });

    it('should maintain all HistoryPage functionality in Sidebar context', async () => {
      const mockSelectTranslation = vi.fn();
      const mockToggleFavorite = vi.fn();
      
      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory 
            onSelectTranslation={mockSelectTranslation}
            onToggleFavorite={mockToggleFavorite}
          />
        </Sidebar>
      );

      // Verify search works
      const searchInput = screen.getByPlaceholderText('Search translations...');
      expect(searchInput).toBeInTheDocument();
      fireEvent.change(searchInput, { target: { value: 'test' } });
      expect(searchInput).toHaveValue('test');

      // Verify filters work
      const filterButton = screen.getByLabelText('Toggle filters');
      fireEvent.click(filterButton);
      await waitFor(() => {
        expect(screen.getByText('Source Language')).toBeInTheDocument();
      });

      // Verify view details works
      const translationCard = screen.getByText('Hello world').closest('div[class*="cursor-pointer"]');
      fireEvent.click(translationCard!);
      await waitFor(() => {
        expect(mockSelectTranslation).toHaveBeenCalled();
      });
    });
  });

  describe('Error and Edge Cases', () => {
    it('should handle empty translation list', () => {
      vi.mocked(useTranslationHistory).mockReturnValue({
        translations: [],
        lastEvaluatedKey: undefined,
        count: 0,
        isLoading: false,
        isError: false,
        error: null,
        refetch: vi.fn(),
        hasNextPage: false,
      });

      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      expect(screen.getByText('No translation history yet')).toBeInTheDocument();
    });

    it('should handle loading state', () => {
      vi.mocked(useTranslationHistory).mockReturnValue({
        translations: [],
        lastEvaluatedKey: undefined,
        count: 0,
        isLoading: true,
        isError: false,
        error: null,
        refetch: vi.fn(),
        hasNextPage: false,
      });

      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      expect(screen.getByText('Loading translations...')).toBeInTheDocument();
    });

    it('should handle error state', () => {
      vi.mocked(useTranslationHistory).mockReturnValue({
        translations: [],
        lastEvaluatedKey: undefined,
        count: 0,
        isLoading: false,
        isError: true,
        error: new Error('Failed to load'),
        refetch: vi.fn(),
        hasNextPage: false,
      });

      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      expect(screen.getByText('Failed to load translation history')).toBeInTheDocument();
    });

    it('should handle offline mode', () => {
      vi.mocked(useOfflineStatus).mockReturnValue({
        isOnline: false,
        queuedRequests: [],
        syncQueue: vi.fn(),
      });

      render(
        <Sidebar isCollapsed={false}>
          <TranslationHistory />
        </Sidebar>
      );

      expect(screen.getByText('Offline Mode')).toBeInTheDocument();
    });
  });
});
