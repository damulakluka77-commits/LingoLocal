/**
 * Visual Distinction Tests for TranslationHistory Component
 * Task 11.3: Ensure visual distinction from sidebar background
 * 
 * Tests:
 * - Verify translation items are visually distinct from sidebar background (#2b2d54)
 * - Test contrast between text and sidebar background
 * - Verify borders and spacing maintain hierarchy
 * 
 * Validates Requirements 12.4
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TranslationHistory } from './TranslationHistory';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Translation } from '../services/api-client.service';

// Mock the hooks
vi.mock('../hooks/useTranslationHistory', () => ({
  useTranslationHistory: () => ({
    translations: [
      {
        id: '1',
        originalText: 'Hello',
        translatedText: 'Hola',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: new Date().toISOString(),
        confidenceScore: 0.95,
      },
      {
        id: '2',
        originalText: 'Goodbye',
        translatedText: 'Adiós',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: new Date().toISOString(),
        confidenceScore: 0.92,
      },
    ] as Translation[],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    hasNextPage: false,
    lastEvaluatedKey: undefined,
  }),
}));

vi.mock('../hooks/useDeleteTranslation', () => ({
  useDeleteTranslation: () => ({
    deleteTranslation: vi.fn(),
    isDeleting: false,
  }),
}));

vi.mock('../hooks/useOfflineStatus', () => ({
  useOfflineStatus: () => ({
    isOnline: true,
  }),
}));

/**
 * Helper function to calculate relative luminance
 * Based on WCAG 2.1 formula
 */
function getLuminance(hexColor: string): number {
  // Remove # if present
  const hex = hexColor.replace('#', '');
  
  // Convert to RGB
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;
  
  // Apply gamma correction
  const rLinear = r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  const gLinear = g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  const bLinear = b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);
  
  // Calculate luminance
  return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
}

/**
 * Helper function to calculate contrast ratio
 * Based on WCAG 2.1 formula
 */
function getContrastRatio(color1: string, color2: string): number {
  const lum1 = getLuminance(color1);
  const lum2 = getLuminance(color2);
  
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  
  return (lighter + 0.05) / (darker + 0.05);
}

describe('TranslationHistory - Visual Distinction (Task 11.3)', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const renderComponent = (props = {}) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <TranslationHistory simplified={true} {...props} />
      </QueryClientProvider>
    );
  };

  describe('Example 12.4: Visual distinction from sidebar', () => {
    it('should have sufficient contrast between white text and sidebar background', () => {
      /**
       * Validates Requirements 12.4
       * 
       * Test: Verify contrast ratio between white text (#ffffff) and sidebar background (#2b2d54)
       * Expected: Contrast ratio >= 4.5:1 (WCAG AA standard for normal text)
       */
      const sidebarBackground = '#2b2d54';
      const textColor = '#ffffff';
      
      const contrastRatio = getContrastRatio(textColor, sidebarBackground);
      
      // WCAG AA requires 4.5:1 for normal text, 3:1 for large text
      expect(contrastRatio).toBeGreaterThanOrEqual(4.5);
      
      // Log the actual contrast ratio for documentation
      console.log(`Contrast ratio (white text on #2b2d54): ${contrastRatio.toFixed(2)}:1`);
    });

    it('should render translation items with transparent background in simplified mode', () => {
      /**
       * Validates Requirements 12.1
       * 
       * Test: Verify translation items have no background color
       * Expected: Items should not have a background-color style or backgroundColor property
       */
      renderComponent();
      
      const translationItems = screen.getAllByRole('button', { name: /View translation details/i });
      
      translationItems.forEach((item) => {
        const parentDiv = item.closest('div');
        expect(parentDiv).toBeTruthy();
        
        // Check that there's no inline background color
        const style = window.getComputedStyle(parentDiv!);
        const bgColor = style.backgroundColor;
        
        // Should be transparent or inherit from parent
        // Note: In test environment, this might be 'rgba(0, 0, 0, 0)' or 'transparent'
        expect(bgColor === 'transparent' || bgColor === 'rgba(0, 0, 0, 0)' || bgColor === '').toBeTruthy();
      });
    });

    it('should have border styling for visual separation', () => {
      /**
       * Validates Requirements 12.2
       * 
       * Test: Verify translation items have borders for visual separation
       * Expected: Items should have border classes applied
       */
      renderComponent();
      
      const translationItems = screen.getAllByRole('button', { name: /View translation details/i });
      
      translationItems.forEach((item) => {
        const parentDiv = item.closest('div');
        expect(parentDiv).toBeTruthy();
        
        // Check for border classes
        const classes = parentDiv!.className;
        expect(classes).toContain('border');
        expect(classes).toContain('border-transparent');
        expect(classes).toContain('hover:border-white/40');
      });
    });

    it('should have adequate spacing between items', () => {
      /**
       * Validates Requirements 12.2
       * 
       * Test: Verify translation items have spacing for visual hierarchy
       * Expected: Parent container should have space-y class for vertical spacing
       */
      renderComponent();
      
      // Find the container with translation items
      const listContainer = screen.getByRole('list', { name: /Translation history items/i });
      
      // Check for spacing classes
      const classes = listContainer.className;
      expect(classes).toContain('space-y-3');
    });

    it('should have hover state with border color change', () => {
      /**
       * Validates Requirements 12.3
       * 
       * Test: Verify hover state uses border color change instead of background
       * Expected: Items should have hover:border-white/40 class
       */
      renderComponent();
      
      const translationItems = screen.getAllByRole('button', { name: /View translation details/i });
      
      translationItems.forEach((item) => {
        const parentDiv = item.closest('div');
        expect(parentDiv).toBeTruthy();
        
        // Check for hover border class
        const classes = parentDiv!.className;
        expect(classes).toContain('hover:border-white/40');
        
        // Ensure no hover background classes
        expect(classes).not.toContain('hover:bg-');
      });
    });

    it('should have rounded corners for visual polish', () => {
      /**
       * Validates Requirements 12.2
       * 
       * Test: Verify translation items have rounded corners
       * Expected: Items should have rounded-lg class
       */
      renderComponent();
      
      const translationItems = screen.getAllByRole('button', { name: /View translation details/i });
      
      translationItems.forEach((item) => {
        const parentDiv = item.closest('div');
        expect(parentDiv).toBeTruthy();
        
        // Check for rounded corners
        const classes = parentDiv!.className;
        expect(classes).toContain('rounded-lg');
      });
    });

    it('should have padding for content spacing', () => {
      /**
       * Validates Requirements 12.2
       * 
       * Test: Verify translation items have padding for internal spacing
       * Expected: Items should have p-2 class (8px padding)
       */
      renderComponent();
      
      const translationItems = screen.getAllByRole('button', { name: /View translation details/i });
      
      translationItems.forEach((item) => {
        const parentDiv = item.closest('div');
        expect(parentDiv).toBeTruthy();
        
        // Check for padding
        const classes = parentDiv!.className;
        expect(classes).toContain('p-2');
      });
    });

    it('should verify hover border color has sufficient contrast with sidebar', () => {
      /**
       * Validates Requirements 12.4
       * 
       * Test: Verify hover border color (white/40) is visually distinct from sidebar background
       * Expected: Border color should have noticeable difference from background
       * 
       * Note: white/40 means white (#ffffff) at 40% opacity on #2b2d54 background
       * The effective color is a blend: rgba(255, 255, 255, 0.4) over #2b2d54
       * Blended result: approximately #6b6d8f
       */
      const sidebarBackground = '#2b2d54';
      
      // Calculate the blended color: white at 40% opacity over sidebar background
      // Formula: result = (foreground * alpha) + (background * (1 - alpha))
      const alpha = 0.4;
      const bgR = parseInt(sidebarBackground.substring(1, 3), 16);
      const bgG = parseInt(sidebarBackground.substring(3, 5), 16);
      const bgB = parseInt(sidebarBackground.substring(5, 7), 16);
      
      const blendedR = Math.round(255 * alpha + bgR * (1 - alpha));
      const blendedG = Math.round(255 * alpha + bgG * (1 - alpha));
      const blendedB = Math.round(255 * alpha + bgB * (1 - alpha));
      
      const blendedColor = `#${blendedR.toString(16).padStart(2, '0')}${blendedG.toString(16).padStart(2, '0')}${blendedB.toString(16).padStart(2, '0')}`;
      
      // Calculate luminance difference
      const bgLuminance = getLuminance(sidebarBackground);
      const borderLuminance = getLuminance(blendedColor);
      
      // The border should be lighter than the background
      expect(borderLuminance).toBeGreaterThan(bgLuminance);
      
      // Calculate the contrast ratio
      const contrastRatio = getContrastRatio(blendedColor, sidebarBackground);
      
      // For borders, we want at least 3:1 contrast (WCAG 2.1 non-text contrast)
      expect(contrastRatio).toBeGreaterThanOrEqual(3.0);
      
      console.log(`Contrast ratio (hover border white/40 (${blendedColor}) on #2b2d54): ${contrastRatio.toFixed(2)}:1`);
    });
  });

  describe('Contrast Ratio Calculations', () => {
    it('should document all color contrast ratios used in the design', () => {
      /**
       * Documentation test: Calculate and log all contrast ratios
       * This helps verify WCAG compliance across the design
       */
      const colors = {
        sidebarBg: '#2b2d54',
        mainBg: '#1b1f3b',
        inputBg: '#3b3d72',
        button: '#5c5ea3',
        white: '#ffffff',
      };

      // Calculate blended hover border color (white/40)
      const alpha = 0.4;
      const bgR = parseInt(colors.sidebarBg.substring(1, 3), 16);
      const bgG = parseInt(colors.sidebarBg.substring(3, 5), 16);
      const bgB = parseInt(colors.sidebarBg.substring(5, 7), 16);
      
      const blendedR = Math.round(255 * alpha + bgR * (1 - alpha));
      const blendedG = Math.round(255 * alpha + bgG * (1 - alpha));
      const blendedB = Math.round(255 * alpha + bgB * (1 - alpha));
      
      const hoverBorder = `#${blendedR.toString(16).padStart(2, '0')}${blendedG.toString(16).padStart(2, '0')}${blendedB.toString(16).padStart(2, '0')}`;

      console.log('\n=== Color Contrast Ratios ===');
      console.log(`White text on sidebar (${colors.white} on ${colors.sidebarBg}): ${getContrastRatio(colors.white, colors.sidebarBg).toFixed(2)}:1`);
      console.log(`White text on main bg (${colors.white} on ${colors.mainBg}): ${getContrastRatio(colors.white, colors.mainBg).toFixed(2)}:1`);
      console.log(`White text on input bg (${colors.white} on ${colors.inputBg}): ${getContrastRatio(colors.white, colors.inputBg).toFixed(2)}:1`);
      console.log(`Hover border on sidebar (white/40 = ${hoverBorder} on ${colors.sidebarBg}): ${getContrastRatio(hoverBorder, colors.sidebarBg).toFixed(2)}:1`);
      console.log(`Button on sidebar (${colors.button} on ${colors.sidebarBg}): ${getContrastRatio(colors.button, colors.sidebarBg).toFixed(2)}:1`);
      console.log(`Sidebar vs Main bg (${colors.sidebarBg} vs ${colors.mainBg}): ${getContrastRatio(colors.sidebarBg, colors.mainBg).toFixed(2)}:1`);
      console.log('=============================\n');

      // All critical text contrasts should meet WCAG AA (4.5:1)
      expect(getContrastRatio(colors.white, colors.sidebarBg)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(colors.white, colors.mainBg)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(colors.white, colors.inputBg)).toBeGreaterThanOrEqual(4.5);
      
      // Non-text elements (hover border) should meet WCAG AA (3:1)
      expect(getContrastRatio(hoverBorder, colors.sidebarBg)).toBeGreaterThanOrEqual(3.0);
    });
  });
});
