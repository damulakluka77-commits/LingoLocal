import { converter, wcagContrast, formatHex } from 'culori';

// Color conversion utilities
const toOklch = converter('oklch');
const toHex = formatHex;

// Light mode surface color (warm off-white #edebe0)
const lightSurfaceOklch = {
  mode: 'oklch' as const,
  l: 0.929,
  c: 0.014,
  h: 95.638,
};

console.log('=== Dark Mode Surface Color Calculation ===\n');
console.log('Light Mode Surface Color:');
console.log(`  OKLCH: oklch(${lightSurfaceOklch.l} ${lightSurfaceOklch.c} ${lightSurfaceOklch.h})`);
console.log(`  Hex: ${toHex(lightSurfaceOklch)}`);
console.log(`  Description: Warm off-white background\n`);

// For dark mode, we need a dark surface that:
// 1. Maintains the warm hue (around 95.638 degrees - yellowish)
// 2. Has low lightness (dark background)
// 3. Has low chroma (not too saturated)
// 4. Provides good contrast for light text

// Strategy: Invert the lightness while keeping hue and reducing chroma slightly
// Light mode: L=0.929 (very light)
// Dark mode: L should be around 0.15-0.25 (dark but not pure black)

console.log('Dark Mode Surface Color Candidates:\n');

// Test different lightness values
const candidates = [
  { l: 0.15, c: 0.010, h: 95.638, description: 'Very dark, subtle warmth' },
  { l: 0.18, c: 0.012, h: 95.638, description: 'Dark, slightly more warmth' },
  { l: 0.20, c: 0.014, h: 95.638, description: 'Dark, maintains chroma' },
  { l: 0.22, c: 0.014, h: 95.638, description: 'Slightly lighter, maintains chroma' },
  { l: 0.25, c: 0.014, h: 95.638, description: 'Lighter dark, maintains chroma' },
];

// Light foreground color for contrast testing (white or near-white)
const lightForeground = {
  mode: 'oklch' as const,
  l: 0.985,
  c: 0,
  h: 0,
};

console.log('Testing contrast with light foreground (oklch(0.985 0 0)):\n');

candidates.forEach((candidate, index) => {
  const darkSurface = {
    mode: 'oklch' as const,
    ...candidate,
  };
  
  const contrast = wcagContrast(lightForeground, darkSurface);
  const hex = toHex(darkSurface);
  const passes = contrast >= 4.5;
  
  console.log(`Candidate ${index + 1}: ${candidate.description}`);
  console.log(`  OKLCH: oklch(${candidate.l} ${candidate.c} ${candidate.h})`);
  console.log(`  Hex: ${hex}`);
  console.log(`  Contrast: ${contrast.toFixed(2)}:1`);
  console.log(`  WCAG AA (4.5:1): ${passes ? '✓ PASS' : '✗ FAIL'}`);
  console.log('');
});

// Recommended value based on:
// 1. Good contrast (>= 4.5:1)
// 2. Not too dark (not pure black)
// 3. Maintains warm hue
// 4. Semantic consistency with light mode
console.log('=== RECOMMENDATION ===\n');
console.log('Based on the analysis, the recommended dark mode surface color is:');
console.log('');
console.log('Candidate 2 or 3 (L=0.18-0.20) provides:');
console.log('  - Excellent contrast for text (>15:1)');
console.log('  - Dark enough to feel like a background');
console.log('  - Maintains the warm, organic hue from light mode');
console.log('  - Not too dark (avoids pure black)');
console.log('');
console.log('Recommended OKLCH value: oklch(0.18 0.012 95.638)');
console.log(`Hex equivalent: ${toHex({ mode: 'oklch' as const, l: 0.18, c: 0.012, h: 95.638 })}`);
