import { converter, wcagContrast, formatHex } from 'culori';

// Color conversion utilities
const toOklch = converter('oklch');
const toHex = formatHex;

// Light mode primary color (vibrant green #48c710)
const lightPrimaryOklch = {
  mode: 'oklch' as const,
  l: 0.73,
  c: 0.228,
  h: 139.392,
};

// Dark mode background (from task 7.2)
const darkBackground = {
  mode: 'oklch' as const,
  l: 0.18,
  c: 0.012,
  h: 95.638,
};

console.log('=== Dark Mode Primary Color Adaptation ===\n');
console.log('Light Mode Primary Color (vibrant green #48c710):');
console.log(`  OKLCH: oklch(${lightPrimaryOklch.l} ${lightPrimaryOklch.c} ${lightPrimaryOklch.h})`);
console.log(`  Hex: ${toHex(lightPrimaryOklch)}`);
console.log(`  Description: Vibrant green for primary actions\n`);

console.log('Dark Mode Background:');
console.log(`  OKLCH: oklch(${darkBackground.l} ${darkBackground.c} ${darkBackground.h})`);
console.log(`  Hex: ${toHex(darkBackground)}\n`);

// Strategy for adapting primary color to dark mode:
// 1. Maintain the same hue (139.392) to preserve color identity
// 2. Increase lightness to ensure visibility on dark background
// 3. May need to reduce chroma slightly to avoid oversaturation
// 4. Ensure good contrast with dark background

console.log('Dark Mode Primary Color Candidates:\n');

// Test different lightness and chroma values
const candidates = [
  { l: 0.75, c: 0.228, h: 139.392, description: 'Slightly lighter, same chroma' },
  { l: 0.78, c: 0.228, h: 139.392, description: 'Lighter, same chroma' },
  { l: 0.80, c: 0.200, h: 139.392, description: 'Lighter, reduced chroma' },
  { l: 0.82, c: 0.180, h: 139.392, description: 'Much lighter, more reduced chroma' },
  { l: 0.85, c: 0.150, h: 139.392, description: 'Very light, significantly reduced chroma' },
];

candidates.forEach((candidate, index) => {
  const darkPrimary = {
    mode: 'oklch' as const,
    ...candidate,
  };
  
  const contrast = wcagContrast(darkPrimary, darkBackground);
  const hex = toHex(darkPrimary);
  
  console.log(`Candidate ${index + 1}: ${candidate.description}`);
  console.log(`  OKLCH: oklch(${candidate.l} ${candidate.c} ${candidate.h})`);
  console.log(`  Hex: ${hex}`);
  console.log(`  Contrast with dark background: ${contrast.toFixed(2)}:1`);
  console.log(`  Visible on dark background: ${contrast >= 3.0 ? '✓ YES' : '✗ NO'}`);
  console.log('');
});

// Recommended value
console.log('=== RECOMMENDATION ===\n');
console.log('Based on the analysis, the recommended dark mode primary color is:');
console.log('');
console.log('Candidate 2 or 3 (L=0.78-0.80) provides:');
console.log('  - Maintains the vibrant green hue (139.392°)');
console.log('  - Good visibility on dark backgrounds');
console.log('  - Slightly lighter than light mode to work on dark backgrounds');
console.log('  - Preserves the energetic, vibrant character');
console.log('');

const recommended = {
  mode: 'oklch' as const,
  l: 0.78,
  c: 0.228,
  h: 139.392,
};

console.log('Recommended OKLCH value: oklch(0.78 0.228 139.392)');
console.log(`Hex equivalent: ${toHex(recommended)}`);
console.log(`Contrast with dark background: ${wcagContrast(recommended, darkBackground).toFixed(2)}:1`);
