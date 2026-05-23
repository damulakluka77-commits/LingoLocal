import { converter, differenceEuclidean, formatHex } from 'culori';

// Color conversion utilities
const toOklch = converter('oklch');
const toHex = formatHex;

// Target hex color
const hexColor = '#858053';

// Convert to OKLCH
const oklchColor = toOklch(hexColor);

console.log('=== Neutral Color Conversion (#858053) ===\n');
console.log('Input hex color:', hexColor);
console.log('\nOKLCH representation:');
console.log('  L (Lightness):', oklchColor.l);
console.log('  C (Chroma):', oklchColor.c);
console.log('  H (Hue):', oklchColor.h);
console.log('\nFormatted OKLCH string:');
console.log(`  oklch(${oklchColor.l.toFixed(3)} ${oklchColor.c.toFixed(3)} ${oklchColor.h.toFixed(3)})`);

// Validate perceptual difference (round-trip conversion)
const oklchString = `oklch(${oklchColor.l.toFixed(3)} ${oklchColor.c.toFixed(3)} ${oklchColor.h.toFixed(3)})`;
const convertedBackToHex = toHex(oklchColor);
const deltaE = differenceEuclidean()(hexColor, convertedBackToHex);

console.log('\n=== Validation ===');
console.log('Converted back to hex:', convertedBackToHex);
console.log('Delta E (perceptual difference):', deltaE.toFixed(4));
console.log('Passes validation (ΔE < 2):', deltaE < 2 ? '✓ YES' : '✗ NO');

console.log('\n=== CSS Token Value ===');
console.log('Use this value for --muted-foreground token:');
console.log(`  --muted-foreground: oklch(${oklchColor.l.toFixed(3)} ${oklchColor.c.toFixed(3)} ${oklchColor.h.toFixed(3)});`);
