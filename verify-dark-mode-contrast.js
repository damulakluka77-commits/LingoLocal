import { formatCss, parse, converter, wcagContrast } from 'culori';

// Dark mode values from index.css
const darkBackground = 'oklch(0.18 0.012 95.638)';
const darkMutedForeground = 'oklch(0.705 0.015 286.067)';

// Light mode value for comparison
const lightMutedForeground = 'oklch(0.552 0.016 285.938)';

console.log('=== Dark Mode Muted Foreground Verification ===\n');

// Parse colors
const bgColor = parse(darkBackground);
const fgColor = parse(darkMutedForeground);
const lightFgColor = parse(lightMutedForeground);

console.log('Dark mode background:', darkBackground);
console.log('  Lightness:', bgColor.l.toFixed(3));
console.log('  Chroma:', bgColor.c.toFixed(3));
console.log('  Hue:', bgColor.h.toFixed(3));
console.log();

console.log('Dark mode muted-foreground:', darkMutedForeground);
console.log('  Lightness:', fgColor.l.toFixed(3));
console.log('  Chroma:', fgColor.c.toFixed(3));
console.log('  Hue:', fgColor.h.toFixed(3));
console.log();

console.log('Light mode muted-foreground:', lightMutedForeground);
console.log('  Lightness:', lightFgColor.l.toFixed(3));
console.log('  Chroma:', lightFgColor.c.toFixed(3));
console.log('  Hue:', lightFgColor.h.toFixed(3));
console.log();

// Calculate contrast ratio
const contrastRatio = wcagContrast(bgColor, fgColor);

console.log('=== Contrast Analysis ===\n');
console.log('Contrast ratio:', contrastRatio.toFixed(2) + ':1');
console.log();

// WCAG AA requirements
const normalTextRequired = 4.5;
const largeTextRequired = 3.0;

console.log('WCAG AA Requirements:');
console.log('  Normal text: 4.5:1 -', contrastRatio >= normalTextRequired ? '✓ PASS' : '✗ FAIL');
console.log('  Large text: 3.0:1 -', contrastRatio >= largeTextRequired ? '✓ PASS' : '✗ FAIL');
console.log();

// Hue preservation check
const hueDifference = Math.abs(fgColor.h - lightFgColor.h);
console.log('=== Hue Preservation ===\n');
console.log('Light mode hue:', lightFgColor.h.toFixed(3) + '°');
console.log('Dark mode hue:', fgColor.h.toFixed(3) + '°');
console.log('Hue difference:', hueDifference.toFixed(3) + '°');
console.log('Hue preserved:', hueDifference < 5 ? '✓ YES' : '✗ NO');
console.log();

// Lightness inversion check
console.log('=== Lightness Adaptation ===\n');
console.log('Light mode lightness:', lightFgColor.l.toFixed(3), '(darker for light background)');
console.log('Dark mode lightness:', fgColor.l.toFixed(3), '(lighter for dark background)');
console.log('Properly inverted:', fgColor.l > lightFgColor.l ? '✓ YES' : '✗ NO');
console.log();

// Overall assessment
console.log('=== Overall Assessment ===\n');
const passes = contrastRatio >= normalTextRequired && hueDifference < 5 && fgColor.l > lightFgColor.l;
if (passes) {
  console.log('✓ Implementation is CORRECT');
  console.log('  - Contrast ratio meets WCAG AA standards');
  console.log('  - Hue is preserved from light mode');
  console.log('  - Lightness is properly adapted for dark backgrounds');
} else {
  console.log('✗ Implementation needs adjustment');
  if (contrastRatio < normalTextRequired) {
    console.log('  - Contrast ratio is insufficient');
  }
  if (hueDifference >= 5) {
    console.log('  - Hue has drifted too far from light mode');
  }
  if (fgColor.l <= lightFgColor.l) {
    console.log('  - Lightness not properly inverted for dark mode');
  }
}
