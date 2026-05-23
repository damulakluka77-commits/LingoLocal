import { converter, wcagContrast } from 'culori';

const toOklch = converter('oklch');

// Background colors from the updated palette
const backgroundOklch = 'oklch(0.929 0.014 95.638)'; // #edebe0
const primaryOklch = 'oklch(0.73 0.228 139.392)'; // #48c710

/**
 * Calculate foreground color that achieves target contrast ratio
 */
function calculateForegroundColor(backgroundOklch, targetContrast = 4.5) {
  const background = toOklch(backgroundOklch);
  
  // Start with a dark color (low lightness) for light backgrounds
  let lightness = 0.1;
  let bestLightness = lightness;
  let bestContrast = 0;
  
  // Try different lightness values to find one that meets the target
  for (let l = 0.05; l <= 0.95; l += 0.01) {
    const testColor = { mode: 'oklch', l, c: 0.01, h: 95.638 }; // Use similar hue to background
    const contrast = wcagContrast(testColor, background);
    
    if (contrast >= targetContrast && contrast > bestContrast) {
      bestContrast = contrast;
      bestLightness = l;
    }
  }
  
  // Create the final foreground color
  const foregroundColor = { mode: 'oklch', l: bestLightness, c: 0.01, h: 95.638 };
  const finalContrast = wcagContrast(foregroundColor, background);
  
  return {
    oklch: foregroundColor,
    oklchString: `oklch(${foregroundColor.l.toFixed(3)} ${foregroundColor.c.toFixed(3)} ${foregroundColor.h.toFixed(3)})`,
    contrast: finalContrast,
  };
}

// Calculate --foreground (text on background #edebe0)
console.log('Calculating --foreground color:');
console.log('Background: oklch(0.929 0.014 95.638) (#edebe0)');
const foreground = calculateForegroundColor(backgroundOklch, 4.5);
console.log(`Foreground: ${foreground.oklchString}`);
console.log(`Contrast Ratio: ${foreground.contrast.toFixed(2)}:1`);
console.log(`Meets WCAG AA (4.5:1): ${foreground.contrast >= 4.5 ? 'YES' : 'NO'}`);
console.log('');

// Calculate --primary-foreground (text on primary #48c710)
console.log('Calculating --primary-foreground color:');
console.log('Primary Background: oklch(0.73 0.228 139.392) (#48c710)');
const primaryForeground = calculateForegroundColor(primaryOklch, 4.5);
console.log(`Primary Foreground: ${primaryForeground.oklchString}`);
console.log(`Contrast Ratio: ${primaryForeground.contrast.toFixed(2)}:1`);
console.log(`Meets WCAG AA (4.5:1): ${primaryForeground.contrast >= 4.5 ? 'YES' : 'NO'}`);
