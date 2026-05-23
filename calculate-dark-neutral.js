import { converter, wcagContrast } from 'culori';

const toOklch = converter('oklch');

// Light mode neutral color: #858053
const lightNeutralHex = '#858053';
const lightNeutral = toOklch(lightNeutralHex);

console.log('Light Mode Neutral Color:');
console.log(`  Hex: ${lightNeutralHex}`);
console.log(`  OKLCH: oklch(${lightNeutral.l.toFixed(3)} ${lightNeutral.c.toFixed(3)} ${lightNeutral.h.toFixed(3)})`);

// Dark mode background (from current index.css)
const darkBackground = 'oklch(0.18 0.012 95.638)';

console.log('\nDark Mode Background:');
console.log(`  OKLCH: ${darkBackground}`);

// For dark mode, we need to adapt the neutral color to maintain contrast
// The lightness should be increased (lighter text on dark background)
// while preserving hue and chroma relationships

// Strategy: Increase lightness while maintaining hue and chroma
// Target: At least 3:1 contrast for borders, 4.5:1 for text

console.log('\n--- Calculating Dark Mode --muted-foreground ---');
console.log('Target: 4.5:1 contrast ratio for text');

// Start with a lightness that should work for text on dark background
let mutedForegroundL = 0.7; // Start with a reasonable value
let mutedForeground = {
  mode: 'oklch',
  l: mutedForegroundL,
  c: lightNeutral.c,
  h: lightNeutral.h
};

let contrast = wcagContrast(mutedForeground, darkBackground);
console.log(`Initial attempt: L=${mutedForegroundL.toFixed(3)}, Contrast=${contrast.toFixed(2)}:1`);

// Adjust to get close to 4.5:1 (but not too high)
const targetContrast = 4.5;
const step = 0.01;

while (contrast < targetContrast && mutedForegroundL < 1) {
  mutedForegroundL += step;
  mutedForeground.l = mutedForegroundL;
  contrast = wcagContrast(mutedForeground, darkBackground);
}

console.log(`Final --muted-foreground: oklch(${mutedForeground.l.toFixed(3)} ${mutedForeground.c.toFixed(3)} ${mutedForeground.h.toFixed(3)})`);
console.log(`Contrast ratio: ${contrast.toFixed(2)}:1`);

console.log('\n--- Calculating Dark Mode --border ---');
console.log('Target: 3:1 contrast ratio for borders');

// For borders, we need less contrast (3:1)
let borderL = 0.35; // Start with a lower value
let border = {
  mode: 'oklch',
  l: borderL,
  c: lightNeutral.c,
  h: lightNeutral.h
};

let borderContrast = wcagContrast(border, darkBackground);
console.log(`Initial attempt: L=${borderL.toFixed(3)}, Contrast=${borderContrast.toFixed(2)}:1`);

// Adjust to get close to 3:1
const targetBorderContrast = 3;

while (borderContrast < targetBorderContrast && borderL < 1) {
  borderL += step;
  border.l = borderL;
  borderContrast = wcagContrast(border, darkBackground);
}

console.log(`Final --border: oklch(${border.l.toFixed(3)} ${border.c.toFixed(3)} ${border.h.toFixed(3)})`);
console.log(`Contrast ratio: ${borderContrast.toFixed(2)}:1`);

console.log('\n--- Summary ---');
console.log(`--muted-foreground: oklch(${mutedForeground.l.toFixed(3)} ${mutedForeground.c.toFixed(3)} ${mutedForeground.h.toFixed(3)})`);
console.log(`--border: oklch(${border.l.toFixed(3)} ${border.c.toFixed(3)} ${border.h.toFixed(3)})`);
console.log(`--input: oklch(${border.l.toFixed(3)} ${border.c.toFixed(3)} ${border.h.toFixed(3)}) (derives from --border)`);
