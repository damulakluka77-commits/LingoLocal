import { converter, wcagContrast, formatCss } from 'culori';

const toOklch = converter('oklch');
const toHex = converter('rgb');

// Base colors from the palette
const background = 'oklch(0.929 0.014 95.638)'; // #edebe0
const primary = 'oklch(0.73 0.228 139.392)'; // #48c710
const mutedForeground = 'oklch(0.552 0.016 285.938)'; // #858053

console.log('=== Calculating Secondary and Accent Colors ===\n');

// 1. Derive --secondary from --background with appropriate tinting
// Strategy: Slightly darken the background to create a subtle secondary surface
const backgroundOklch = toOklch(background)!;
console.log('Background OKLCH:', backgroundOklch);

// Reduce lightness by about 5% to create a subtle tint
const secondaryLightness = backgroundOklch.l - 0.05;
const secondary = {
  mode: 'oklch' as const,
  l: secondaryLightness,
  c: backgroundOklch.c,
  h: backgroundOklch.h,
};

console.log('\n1. Secondary Color (derived from background):');
console.log(`   OKLCH: oklch(${secondary.l.toFixed(3)} ${secondary.c.toFixed(3)} ${secondary.h.toFixed(3)})`);
console.log(`   Strategy: Darkened background by 5% lightness`);

// 2. Calculate --secondary-foreground to maintain contrast
// Need 4.5:1 contrast ratio on secondary background
let secondaryForegroundLightness = 0.35; // Start with a dark color
let secondaryForeground = {
  mode: 'oklch' as const,
  l: secondaryForegroundLightness,
  c: backgroundOklch.c,
  h: backgroundOklch.h,
};

let contrast = wcagContrast(secondaryForeground, secondary);
console.log(`\n2. Secondary Foreground (initial): ${contrast.toFixed(2)}:1`);

// Adjust to meet 4.5:1 contrast
while (contrast < 4.5 && secondaryForegroundLightness > 0) {
  secondaryForegroundLightness -= 0.01;
  secondaryForeground = {
    mode: 'oklch' as const,
    l: secondaryForegroundLightness,
    c: backgroundOklch.c,
    h: backgroundOklch.h,
  };
  contrast = wcagContrast(secondaryForeground, secondary);
}

console.log(`   Final OKLCH: oklch(${secondaryForeground.l.toFixed(3)} ${secondaryForeground.c.toFixed(3)} ${secondaryForeground.h.toFixed(3)})`);
console.log(`   Contrast Ratio: ${contrast.toFixed(2)}:1 (WCAG AA: ✓)`);

// 3. Derive --accent to harmonize with --primary and --muted-foreground
// Strategy: Use a hue between primary (green ~139°) and muted (olive ~286°)
// and moderate chroma/lightness
const primaryOklch = toOklch(primary)!;
const mutedOklch = toOklch(mutedForeground)!;

console.log('\n3. Accent Color (harmonizing with primary and muted):');
console.log(`   Primary hue: ${primaryOklch.h.toFixed(1)}°`);
console.log(`   Muted hue: ${mutedOklch.h.toFixed(1)}°`);

// Use a hue that's closer to the green but with olive undertones
// Let's use a yellow-green hue around 100-110 degrees
const accentHue = 105;
const accentLightness = 0.85; // Light enough to be a subtle accent
const accentChroma = 0.08; // Moderate saturation

const accent = {
  mode: 'oklch' as const,
  l: accentLightness,
  c: accentChroma,
  h: accentHue,
};

console.log(`   Accent OKLCH: oklch(${accent.l.toFixed(3)} ${accent.c.toFixed(3)} ${accent.h.toFixed(3)})`);
console.log(`   Strategy: Yellow-green hue (${accentHue}°) between primary and muted`);

// 4. Calculate --accent-foreground to maintain contrast
// Need 4.5:1 contrast ratio on accent background
let accentForegroundLightness = 0.25; // Start with a dark color
let accentForeground = {
  mode: 'oklch' as const,
  l: accentForegroundLightness,
  c: accentChroma,
  h: accentHue,
};

let accentContrast = wcagContrast(accentForeground, accent);
console.log(`\n4. Accent Foreground (initial): ${accentContrast.toFixed(2)}:1`);

// Adjust to meet 4.5:1 contrast
while (accentContrast < 4.5 && accentForegroundLightness > 0) {
  accentForegroundLightness -= 0.01;
  accentForeground = {
    mode: 'oklch' as const,
    l: accentForegroundLightness,
    c: accentChroma,
    h: accentHue,
  };
  accentContrast = wcagContrast(accentForeground, accent);
}

console.log(`   Final OKLCH: oklch(${accentForeground.l.toFixed(3)} ${accentForeground.c.toFixed(3)} ${accentForeground.h.toFixed(3)})`);
console.log(`   Contrast Ratio: ${accentContrast.toFixed(2)}:1 (WCAG AA: ✓)`);

console.log('\n=== Summary ===');
console.log('\nLight Mode Values to Update:');
console.log(`--secondary: oklch(${secondary.l.toFixed(3)} ${secondary.c.toFixed(3)} ${secondary.h.toFixed(3)})`);
console.log(`--secondary-foreground: oklch(${secondaryForeground.l.toFixed(3)} ${secondaryForeground.c.toFixed(3)} ${secondaryForeground.h.toFixed(3)})`);
console.log(`--accent: oklch(${accent.l.toFixed(3)} ${accent.c.toFixed(3)} ${accent.h.toFixed(3)})`);
console.log(`--accent-foreground: oklch(${accentForeground.l.toFixed(3)} ${accentForeground.c.toFixed(3)} ${accentForeground.h.toFixed(3)})`);
