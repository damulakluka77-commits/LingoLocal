/**
 * Script to calculate foreground color for light mode
 * Task 3.1: Calculate foreground color that achieves 4.5:1 contrast on background (#edebe0)
 */

import { converter, wcagContrast, formatCss } from 'culori';

const toOklch = converter('oklch');
const toHex = converter('rgb');

// Background color from task 2.2
const BACKGROUND_HEX = '#edebe0';

// Convert background to OKLCH
const backgroundOklch = toOklch(BACKGROUND_HEX);
console.log('\n=== Background Color ===');
console.log('Hex:', BACKGROUND_HEX);
console.log('OKLCH:', backgroundOklch);
console.log('Formatted:', formatCss(backgroundOklch));

// Function to find foreground color with target contrast
function findForegroundWithContrast(
  background: string,
  targetContrast: number,
  tolerance: number = 0.1
): { oklch: any; hex: string; contrast: number; formatted: string } | null {
  // Start with black and gradually lighten until we hit the target contrast
  // For a light background, we need a dark foreground
  
  let bestMatch = null;
  let bestDiff = Infinity;
  
  // Try different lightness values from 0 (black) to 0.5 (mid-gray)
  for (let l = 0; l <= 0.5; l += 0.001) {
    // Use very low chroma for neutral gray-black
    const testColor = { mode: 'oklch' as const, l, c: 0.005, h: 285.823 };
    const contrast = wcagContrast(background, testColor);
    
    const diff = Math.abs(contrast - targetContrast);
    
    if (diff < bestDiff) {
      bestDiff = diff;
      bestMatch = {
        oklch: testColor,
        hex: toHex(testColor) || '',
        contrast,
        formatted: formatCss(testColor),
      };
    }
    
    // If we've exceeded the target, we can stop
    if (contrast > targetContrast + tolerance) {
      break;
    }
  }
  
  return bestMatch;
}

// Calculate foreground color for 4.5:1 contrast (WCAG AA for normal text)
console.log('\n=== Calculating Foreground Color ===');
console.log('Target contrast ratio: 4.5:1 (WCAG AA)');

const foreground = findForegroundWithContrast(BACKGROUND_HEX, 4.5);

if (foreground) {
  console.log('\n=== Foreground Color Result ===');
  console.log('OKLCH:', foreground.oklch);
  console.log('Formatted:', foreground.formatted);
  console.log('Hex:', foreground.hex);
  console.log('Actual contrast ratio:', foreground.contrast.toFixed(2) + ':1');
  console.log('Meets WCAG AA (≥4.5:1):', foreground.contrast >= 4.5 ? '✓ YES' : '✗ NO');
  
  // Also check WCAG AAA (7:1)
  console.log('Meets WCAG AAA (≥7:1):', foreground.contrast >= 7 ? '✓ YES' : '✗ NO');
  
  console.log('\n=== CSS Token Value ===');
  console.log(`--foreground: ${foreground.formatted};`);
} else {
  console.log('ERROR: Could not find suitable foreground color');
}

// Also calculate a slightly darker version for better readability
console.log('\n=== Alternative: Higher Contrast (7:1 for WCAG AAA) ===');
const foregroundAAA = findForegroundWithContrast(BACKGROUND_HEX, 7);

if (foregroundAAA) {
  console.log('OKLCH:', foregroundAAA.oklch);
  console.log('Formatted:', foregroundAAA.formatted);
  console.log('Hex:', foregroundAAA.hex);
  console.log('Actual contrast ratio:', foregroundAAA.contrast.toFixed(2) + ':1');
  console.log('Meets WCAG AAA (≥7:1):', foregroundAAA.contrast >= 7 ? '✓ YES' : '✗ NO');
  console.log(`--foreground: ${foregroundAAA.formatted};`);
}
