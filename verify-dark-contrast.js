import { converter, wcagContrast } from 'culori';

const toOklch = converter('oklch');

// Dark mode colors from index.css
const darkBackground = 'oklch(0.18 0.012 95.638)';
const darkSecondary = 'oklch(0.28 0.015 95.638)';
const darkSecondaryForeground = 'oklch(0.85 0.012 95.638)';
const darkAccent = 'oklch(0.35 0.080 105.000)';
const darkAccentForeground = 'oklch(0.88 0.080 105.000)';

console.log('Dark Mode Contrast Validation\n');
console.log('='.repeat(60));

// Verify secondary-foreground on secondary
const secondaryContrast = wcagContrast(darkSecondaryForeground, darkSecondary);
console.log('\n--secondary-foreground on --secondary:');
console.log(`  Foreground: ${darkSecondaryForeground}`);
console.log(`  Background: ${darkSecondary}`);
console.log(`  Contrast Ratio: ${secondaryContrast.toFixed(2)}:1`);
console.log(`  WCAG AA Requirement: 4.5:1`);
console.log(`  Passes: ${secondaryContrast >= 4.5 ? '✓ YES' : '✗ NO'}`);

// Verify accent-foreground on accent
const accentContrast = wcagContrast(darkAccentForeground, darkAccent);
console.log('\n--accent-foreground on --accent:');
console.log(`  Foreground: ${darkAccentForeground}`);
console.log(`  Background: ${darkAccent}`);
console.log(`  Contrast Ratio: ${accentContrast.toFixed(2)}:1`);
console.log(`  WCAG AA Requirement: 4.5:1`);
console.log(`  Passes: ${accentContrast >= 4.5 ? '✓ YES' : '✗ NO'}`);

console.log('\n' + '='.repeat(60));
console.log('\nSummary:');
console.log(`  Secondary contrast: ${secondaryContrast >= 4.5 ? '✓ PASS' : '✗ FAIL'}`);
console.log(`  Accent contrast: ${accentContrast >= 4.5 ? '✓ PASS' : '✗ FAIL'}`);
console.log(`  Overall: ${secondaryContrast >= 4.5 && accentContrast >= 4.5 ? '✓ ALL PASS' : '✗ NEEDS ADJUSTMENT'}`);
