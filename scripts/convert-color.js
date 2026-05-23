import { formatHex, formatCss, parse, converter, differenceEuclidean } from 'culori';

// Convert hex to OKLCH - Surface Color
const hexColor = '#edebe0';
const oklchColor = converter('oklch');
const converted = oklchColor(hexColor);

console.log('=== Surface Color Conversion (#edebe0) ===');
console.log('Original hex color:', hexColor);
console.log('Converted to OKLCH:', converted);
console.log('OKLCH CSS format:', formatCss(converted));

// Validate perceptual difference (round-trip conversion)
const backToHex = formatHex(converted);
console.log('Round-trip back to hex:', backToHex);

// Calculate Delta E (perceptual difference)
const original = parse(hexColor);
const roundTrip = parse(backToHex);
const deltaE = differenceEuclidean()(original, roundTrip);

console.log('Delta E (perceptual difference):', deltaE);
console.log('Passes validation (ΔE < 2):', deltaE < 2 ? '✓ PASS' : '✗ FAIL');

// Format for CSS
const l = converted.l.toFixed(3);
const c = converted.c.toFixed(3);
const h = converted.h.toFixed(3);
console.log(`\nCSS Token Value: oklch(${l} ${c} ${h})`);
console.log('\nTarget tokens: --background, --card, --popover, --sidebar');
