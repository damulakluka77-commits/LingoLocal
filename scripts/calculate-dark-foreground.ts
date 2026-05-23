import { converter, wcagContrast } from 'culori';

const toOklch = converter('oklch');

// Dark mode background colors from tasks 7.1-7.3
const darkBackground = 'oklch(0.18 0.012 95.638)'; // Task 7.2
const darkPrimary = 'oklch(0.92 0.004 286.32)'; // Task 7.1

/**
 * Calculate foreground color that achieves target contrast ratio on background
 */
function calculateForegroundColor(
  background: string,
  targetContrast: number,
  preferredHue: number = 0,
  preferredChroma: number = 0
): { oklch: string; contrast: number } {
  const bgOklch = toOklch(background);
  if (!bgOklch) {
    throw new Error(`Invalid background color: ${background}`);
  }

  // For dark backgrounds, we need light foreground colors
  // Start with high lightness and adjust
  let lightness = 0.985; // Start very light
  const step = 0.001;
  
  let bestColor = { mode: 'oklch' as const, l: lightness, c: preferredChroma, h: preferredHue };
  let bestContrast = wcagContrast(bestColor, background);
  
  // Try to find a color that meets the target contrast
  while (lightness > 0.5 && bestContrast < targetContrast) {
    lightness -= step;
    const testColor = { mode: 'oklch' as const, l: lightness, c: preferredChroma, h: preferredHue };
    const contrast = wcagContrast(testColor, background);
    
    if (contrast >= targetContrast) {
      bestColor = testColor;
      bestContrast = contrast;
      break;
    }
    
    bestColor = testColor;
    bestContrast = contrast;
  }
  
  // If we still don't have enough contrast, try increasing lightness
  if (bestContrast < targetContrast) {
    lightness = 0.985;
    while (lightness <= 1.0 && bestContrast < targetContrast) {
      const testColor = { mode: 'oklch' as const, l: lightness, c: preferredChroma, h: preferredHue };
      const contrast = wcagContrast(testColor, background);
      
      if (contrast >= targetContrast) {
        bestColor = testColor;
        bestContrast = contrast;
        break;
      }
      
      bestColor = testColor;
      bestContrast = contrast;
      lightness += step;
    }
  }
  
  return {
    oklch: `oklch(${bestColor.l.toFixed(3)} ${bestColor.c} ${bestColor.h})`,
    contrast: bestContrast,
  };
}

console.log('=== Dark Mode Foreground Color Calculations ===\n');

// 1. Calculate --foreground for dark mode (body text on dark background)
console.log('1. Dark Mode --foreground (body text)');
console.log(`   Background: ${darkBackground}`);
console.log(`   Target Contrast: 4.5:1 (WCAG AA for normal text)`);

const darkForeground = calculateForegroundColor(darkBackground, 4.5, 0, 0);
console.log(`   Calculated: ${darkForeground.oklch}`);
console.log(`   Actual Contrast: ${darkForeground.contrast.toFixed(2)}:1`);
console.log(`   Passes WCAG AA: ${darkForeground.contrast >= 4.5 ? 'YES ✓' : 'NO ✗'}\n`);

// 2. Calculate --primary-foreground for dark mode (text on dark primary)
console.log('2. Dark Mode --primary-foreground (text on primary)');
console.log(`   Primary Background: ${darkPrimary}`);
console.log(`   Target Contrast: 4.5:1 (WCAG AA for normal text)`);

const darkPrimaryForeground = calculateForegroundColor(darkPrimary, 4.5, 285.885, 0.006);
console.log(`   Calculated: ${darkPrimaryForeground.oklch}`);
console.log(`   Actual Contrast: ${darkPrimaryForeground.contrast.toFixed(2)}:1`);
console.log(`   Passes WCAG AA: ${darkPrimaryForeground.contrast >= 4.5 ? 'YES ✓' : 'NO ✗'}\n`);

// 3. Verify current values in index.css
console.log('=== Current Values in index.css ===\n');
const currentDarkForeground = 'oklch(0.985 0 0)';
const currentDarkPrimaryForeground = 'oklch(0.21 0.006 285.885)';

console.log('Current --foreground:');
console.log(`   Value: ${currentDarkForeground}`);
console.log(`   Contrast on dark background: ${wcagContrast(currentDarkForeground, darkBackground).toFixed(2)}:1`);
console.log(`   Passes WCAG AA: ${wcagContrast(currentDarkForeground, darkBackground) >= 4.5 ? 'YES ✓' : 'NO ✗'}\n`);

console.log('Current --primary-foreground:');
console.log(`   Value: ${currentDarkPrimaryForeground}`);
console.log(`   Contrast on dark primary: ${wcagContrast(currentDarkPrimaryForeground, darkPrimary).toFixed(2)}:1`);
console.log(`   Passes WCAG AA: ${wcagContrast(currentDarkPrimaryForeground, darkPrimary) >= 4.5 ? 'YES ✓' : 'NO ✗'}\n`);

// 4. Summary
console.log('=== Summary ===\n');
console.log('Recommended OKLCH values for task 8.4:');
console.log(`  --foreground: ${darkForeground.oklch} (contrast: ${darkForeground.contrast.toFixed(2)}:1)`);
console.log(`  --primary-foreground: ${darkPrimaryForeground.oklch} (contrast: ${darkPrimaryForeground.contrast.toFixed(2)}:1)`);
