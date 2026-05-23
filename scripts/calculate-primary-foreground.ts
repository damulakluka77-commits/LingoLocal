import { converter, wcagContrast, formatHex } from 'culori';

// Color conversion utilities
const toOklch = converter('oklch');
const toHex = formatHex;

// Primary color from requirements
const PRIMARY_HEX = '#48c710';
const TARGET_CONTRAST = 4.5;

/**
 * Calculate the appropriate foreground color for the primary background
 * that achieves WCAG AA contrast ratio of 4.5:1
 */
function calculatePrimaryForeground() {
  console.log('=== Primary Foreground Color Calculation ===\n');
  console.log(`Primary color (background): ${PRIMARY_HEX}`);
  console.log(`Target contrast ratio: ${TARGET_CONTRAST}:1 (WCAG AA)\n`);

  // Convert primary color to OKLCH
  const primaryOklch = toOklch(PRIMARY_HEX);
  if (!primaryOklch) {
    throw new Error('Failed to convert primary color to OKLCH');
  }

  console.log('Primary color in OKLCH:');
  console.log(`  L: ${primaryOklch.l.toFixed(3)}`);
  console.log(`  C: ${primaryOklch.c.toFixed(3)}`);
  console.log(`  H: ${primaryOklch.h?.toFixed(3)}\n`);

  // Test white and black for contrast
  const whiteContrast = wcagContrast(PRIMARY_HEX, '#ffffff');
  const blackContrast = wcagContrast(PRIMARY_HEX, '#000000');

  console.log('Testing standard foreground colors:');
  console.log(`  White (#ffffff) contrast: ${whiteContrast.toFixed(2)}:1`);
  console.log(`  Black (#000000) contrast: ${blackContrast.toFixed(2)}:1\n`);

  // Determine which direction to go (lighter or darker)
  let foregroundColor;
  let contrastRatio;

  if (whiteContrast >= TARGET_CONTRAST) {
    console.log('✓ White meets the contrast requirement');
    foregroundColor = '#ffffff';
    contrastRatio = whiteContrast;
  } else if (blackContrast >= TARGET_CONTRAST) {
    console.log('✓ Black meets the contrast requirement');
    foregroundColor = '#000000';
    contrastRatio = blackContrast;
  } else {
    // Need to find a color that works
    // Since primary is a vibrant green (medium lightness), we'll try adjusting lightness
    console.log('Neither pure white nor black meets the requirement.');
    console.log('Searching for optimal foreground color...\n');

    // Try lighter colors (increasing lightness)
    let bestColor = '#ffffff';
    let bestContrast = whiteContrast;

    for (let l = 0.95; l >= 0.85; l -= 0.01) {
      const testColor = { mode: 'oklch' as const, l, c: 0, h: 0 };
      const testHex = toHex(testColor);
      if (testHex) {
        const contrast = wcagContrast(PRIMARY_HEX, testHex);
        if (contrast >= TARGET_CONTRAST && contrast > bestContrast) {
          bestColor = testHex;
          bestContrast = contrast;
        }
      }
    }

    foregroundColor = bestColor;
    contrastRatio = bestContrast;
  }

  // Convert the chosen foreground color to OKLCH
  const foregroundOklch = toOklch(foregroundColor);
  if (!foregroundOklch) {
    throw new Error('Failed to convert foreground color to OKLCH');
  }

  console.log('\n=== Result ===');
  console.log(`Foreground color (hex): ${foregroundColor}`);
  console.log(`Contrast ratio: ${contrastRatio.toFixed(2)}:1`);
  console.log(`WCAG AA compliance: ${contrastRatio >= TARGET_CONTRAST ? '✓ PASS' : '✗ FAIL'}\n`);

  console.log('Foreground color in OKLCH:');
  console.log(`  L: ${foregroundOklch.l.toFixed(3)}`);
  console.log(`  C: ${foregroundOklch.c.toFixed(3)}`);
  console.log(`  H: ${foregroundOklch.h?.toFixed(3) || '0'}\n`);

  // Format for CSS
  const cssValue = `oklch(${foregroundOklch.l.toFixed(3)} ${foregroundOklch.c.toFixed(3)} ${foregroundOklch.h?.toFixed(3) || '0'})`;
  console.log('CSS custom property value:');
  console.log(`  --primary-foreground: ${cssValue}`);

  return {
    hex: foregroundColor,
    oklch: foregroundOklch,
    cssValue,
    contrastRatio,
  };
}

// Run the calculation
try {
  calculatePrimaryForeground();
} catch (error) {
  console.error('Error:', error);
  process.exit(1);
}
