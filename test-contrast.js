// Temporary script to calculate appropriate dark mode primary color
import { formatHex, formatCss, wcagContrast as contrast, oklch } from 'culori';

// Current colors
const darkBackground = oklch(0.141, 0.005, 285.823);
const lightPrimary = oklch(0.73, 0.228, 139.392);

console.log('Light mode primary (vibrant green):', formatCss(lightPrimary));
console.log('Dark mode background:', formatCss(darkBackground));

// Test different lightness values for dark mode primary
// Keep the same hue (139.392) and chroma (0.228) from light mode
console.log('\nTesting different lightness values for dark mode primary:');

for (let lightness = 0.65; lightness <= 0.85; lightness += 0.05) {
  const testPrimary = oklch(lightness, 0.228, 139.392);
  const contrastRatio = contrast(testPrimary, darkBackground);
  const passes = contrastRatio >= 3.0; // Minimum for UI components
  console.log(`L=${lightness.toFixed(2)}: contrast=${contrastRatio.toFixed(2)}:1 ${passes ? '✓' : '✗'}`);
}

// Find optimal value (aiming for 4.5:1 for better readability)
console.log('\nFinding optimal lightness for 4.5:1 contrast:');
for (let lightness = 0.70; lightness <= 0.80; lightness += 0.01) {
  const testPrimary = oklch(lightness, 0.228, 139.392);
  const contrastRatio = contrast(testPrimary, darkBackground);
  if (contrastRatio >= 4.5) {
    console.log(`Optimal: L=${lightness.toFixed(2)}, contrast=${contrastRatio.toFixed(2)}:1`);
    console.log('OKLCH value:', formatCss(testPrimary));
    console.log('Hex equivalent:', formatHex(testPrimary));
    break;
  }
}
