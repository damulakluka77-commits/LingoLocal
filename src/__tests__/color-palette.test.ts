import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import postcss from 'postcss';
import { converter, formatCss, wcagContrast, differenceEuclidean, formatHex } from 'culori';

// Color conversion utilities
const toRgb = converter('rgb');
const toOklch = converter('oklch');
const toHex = formatHex;

// Baseline values captured from original index.css (non-color tokens)
const BASELINE_VALUES = {
  radius: {
    '--radius': '0.625rem',
  },
  chartColors: {
    '--chart-1': 'oklch(0.646 0.222 41.116)',
    '--chart-2': 'oklch(0.6 0.118 184.704)',
    '--chart-3': 'oklch(0.398 0.07 227.392)',
    '--chart-4': 'oklch(0.828 0.189 84.429)',
    '--chart-5': 'oklch(0.769 0.188 70.08)',
  },
};

// Test utilities
interface ParsedTokens {
  [key: string]: string;
}

/**
 * Parse CSS custom properties from a CSS file
 */
function parseCSSFile(filePath: string): postcss.Root {
  const cssContent = readFileSync(filePath, 'utf-8');
  return postcss.parse(cssContent);
}

/**
 * Extract tokens from a specific selector (:root or .dark)
 */
function extractTokensFromSelector(root: postcss.Root, selector: string): ParsedTokens {
  const tokens: ParsedTokens = {};
  
  root.walkRules(selector, (rule) => {
    rule.walkDecls((decl) => {
      if (decl.prop.startsWith('--')) {
        tokens[decl.prop] = decl.value.trim();
      }
    });
  });
  
  return tokens;
}

/**
 * Calculate WCAG contrast ratio between two colors
 */
function calculateContrast(color1: string, color2: string): number {
  return wcagContrast(color1, color2);
}

/**
 * Calculate perceptual difference (Delta E) between two colors
 */
function calculateDeltaE(color1: string, color2: string): number {
  return differenceEuclidean()(color1, color2);
}

/**
 * Convert OKLCH string to hex color
 */
function oklchStringToHex(oklchString: string): string {
  // Parse OKLCH string format: "oklch(L C H)" or "oklch(L C H / A%)"
  const match = oklchString.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)%?)?\)/);
  
  if (!match) {
    throw new Error(`Invalid OKLCH format: ${oklchString}`);
  }
  
  const [, l, c, h, a] = match;
  const oklchColor = {
    mode: 'oklch' as const,
    l: parseFloat(l),
    c: parseFloat(c),
    h: parseFloat(h),
    ...(a ? { alpha: parseFloat(a) / 100 } : {}),
  };
  
  // Convert OKLCH to hex using formatHex
  const hex = toHex(oklchColor);
  if (!hex) {
    throw new Error(`Failed to convert OKLCH to hex: ${oklchString}`);
  }
  
  return hex;
}

/**
 * Convert hex color to OKLCH and compare with target OKLCH string
 */
function hexMatchesOklch(hexColor: string, oklchString: string, tolerance: number = 2): boolean {
  const oklchFromHex = toOklch(hexColor);
  if (!oklchFromHex) return false;
  
  const targetHex = oklchStringToHex(oklchString);
  const deltaE = calculateDeltaE(hexColor, targetHex);
  
  return deltaE < tolerance;
}

/**
 * Validate OKLCH format using regex
 */
function isValidOklchFormat(value: string): boolean {
  // Matches: oklch(L C H) or oklch(L C H / A%)
  // L: 0-1 with optional decimals
  // C: 0-0.4 with decimals
  // H: 0-360 with decimals
  // A: optional opacity 0-100
  const oklchRegex = /^oklch\([0-1](?:\.\d+)?\s+[\d.]+\s+[\d.]+(?:\s*\/\s*[\d.]+%?)?\)$/;
  return oklchRegex.test(value);
}

// Global variables for parsed CSS
let cssRoot: postcss.Root;
let lightModeTokens: ParsedTokens;
let darkModeTokens: ParsedTokens;

beforeAll(() => {
  const cssPath = join(__dirname, '../../src/index.css');
  cssRoot = parseCSSFile(cssPath);
  lightModeTokens = extractTokensFromSelector(cssRoot, ':root');
  darkModeTokens = extractTokensFromSelector(cssRoot, '.dark');
});

describe('Color Palette Update - Testing Infrastructure', () => {
  it('should successfully parse CSS file', () => {
    expect(cssRoot).toBeDefined();
    expect(cssRoot.type).toBe('root');
  });

  it('should extract tokens from :root selector', () => {
    expect(Object.keys(lightModeTokens).length).toBeGreaterThan(0);
    expect(lightModeTokens['--radius']).toBeDefined();
  });

  it('should extract tokens from .dark selector', () => {
    expect(Object.keys(darkModeTokens).length).toBeGreaterThan(0);
    expect(darkModeTokens['--background']).toBeDefined();
  });
});

describe('Baseline Value Preservation', () => {
  describe('Radius tokens', () => {
    it('should preserve --radius token value', () => {
      expect(lightModeTokens['--radius']).toBe(BASELINE_VALUES.radius['--radius']);
    });
  });

  describe('Chart color tokens', () => {
    it('should preserve --chart-1 token value', () => {
      expect(lightModeTokens['--chart-1']).toBe(BASELINE_VALUES.chartColors['--chart-1']);
    });

    it('should preserve --chart-2 token value', () => {
      expect(lightModeTokens['--chart-2']).toBe(BASELINE_VALUES.chartColors['--chart-2']);
    });

    it('should preserve --chart-3 token value', () => {
      expect(lightModeTokens['--chart-3']).toBe(BASELINE_VALUES.chartColors['--chart-3']);
    });

    it('should preserve --chart-4 token value', () => {
      expect(lightModeTokens['--chart-4']).toBe(BASELINE_VALUES.chartColors['--chart-4']);
    });

    it('should preserve --chart-5 token value', () => {
      expect(lightModeTokens['--chart-5']).toBe(BASELINE_VALUES.chartColors['--chart-5']);
    });
  });
});

describe('Test Utilities', () => {
  it('should calculate contrast ratio correctly', () => {
    const contrast = calculateContrast('#000000', '#ffffff');
    expect(contrast).toBeCloseTo(21, 0);
  });

  it('should validate OKLCH format correctly', () => {
    expect(isValidOklchFormat('oklch(0.5 0.1 180)')).toBe(true);
    expect(isValidOklchFormat('oklch(0.5 0.1 180 / 50%)')).toBe(true);
    expect(isValidOklchFormat('oklch(1 0 0)')).toBe(true);
    expect(isValidOklchFormat('rgb(255, 0, 0)')).toBe(false);
    expect(isValidOklchFormat('invalid')).toBe(false);
  });

  it('should convert OKLCH string to hex correctly', () => {
    const hex = oklchStringToHex('oklch(1 0 0)');
    expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('should calculate Delta E correctly', () => {
    const deltaE = calculateDeltaE('#ff0000', '#ff0000');
    expect(deltaE).toBeCloseTo(0, 1);
  });
});

// Export utilities for use in other test files
export {
  parseCSSFile,
  extractTokensFromSelector,
  calculateContrast,
  calculateDeltaE,
  hexMatchesOklch,
  isValidOklchFormat,
  oklchStringToHex,
  BASELINE_VALUES,
};

describe('Task 3.3: Border Visibility Validation', () => {
  it('should validate --border color contrast on --background', () => {
    // Get the OKLCH values for background and border
    const backgroundOklch = 'oklch(0.929 0.014 95.638)'; // #edebe0 in OKLCH
    const neutralColorHex = '#858053'; // Muted olive
    
    // Convert neutral color to OKLCH to use as border
    const neutralOklch = toOklch(neutralColorHex);
    expect(neutralOklch).toBeDefined();
    
    // Calculate contrast ratio between border and background
    const contrastRatio = calculateContrast(neutralColorHex, backgroundOklch);
    
    console.log('Border Visibility Validation:');
    console.log(`  Background: ${backgroundOklch} (#edebe0)`);
    console.log(`  Border (from #858053): ${JSON.stringify(neutralOklch)}`);
    console.log(`  Contrast Ratio: ${contrastRatio.toFixed(2)}:1`);
    console.log(`  WCAG AA Requirement: 3:1`);
    console.log(`  Passes: ${contrastRatio >= 3 ? 'YES' : 'NO'}`);
    
    // WCAG AA requires 3:1 contrast for borders
    expect(contrastRatio).toBeGreaterThanOrEqual(3);
  });

  it('should calculate adjusted --border color if needed', () => {
    const backgroundOklch = 'oklch(0.929 0.014 95.638)'; // #edebe0 in OKLCH
    const neutralColorHex = '#858053'; // Muted olive
    const neutralOklch = toOklch(neutralColorHex);
    
    // Calculate initial contrast
    const initialContrast = calculateContrast(neutralColorHex, backgroundOklch);
    
    if (initialContrast < 3) {
      console.log('\nAdjusting border color to meet 3:1 contrast requirement...');
      
      // Adjust lightness to achieve 3:1 contrast
      // We need to darken the border color (reduce lightness)
      let adjustedLightness = neutralOklch!.l;
      let adjustedColor = { ...neutralOklch!, l: adjustedLightness };
      let adjustedContrast = calculateContrast(adjustedColor, backgroundOklch);
      
      // Iteratively adjust lightness
      const step = 0.01;
      while (adjustedContrast < 3 && adjustedLightness > 0) {
        adjustedLightness -= step;
        adjustedColor = { ...neutralOklch!, l: adjustedLightness };
        adjustedContrast = calculateContrast(adjustedColor, backgroundOklch);
      }
      
      console.log(`  Original Lightness: ${neutralOklch!.l.toFixed(3)}`);
      console.log(`  Adjusted Lightness: ${adjustedLightness.toFixed(3)}`);
      console.log(`  Original Contrast: ${initialContrast.toFixed(2)}:1`);
      console.log(`  Adjusted Contrast: ${adjustedContrast.toFixed(2)}:1`);
      console.log(`  Adjusted OKLCH: oklch(${adjustedLightness.toFixed(3)} ${neutralOklch!.c.toFixed(3)} ${neutralOklch!.h.toFixed(3)})`);
      
      expect(adjustedContrast).toBeGreaterThanOrEqual(3);
    } else {
      console.log('\nNo adjustment needed - border color already meets 3:1 contrast requirement');
      console.log(`  OKLCH value for --border: oklch(${neutralOklch!.l.toFixed(3)} ${neutralOklch!.c.toFixed(3)} ${neutralOklch!.h.toFixed(3)})`);
    }
  });
});
