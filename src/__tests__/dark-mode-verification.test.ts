import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import postcss from 'postcss';
import { wcagContrast } from 'culori';

interface ParsedTokens {
  [key: string]: string;
}

function parseCSSFile(filePath: string): postcss.Root {
  const cssContent = readFileSync(filePath, 'utf-8');
  return postcss.parse(cssContent);
}

function extractTokensFromSelector(root: postcss.Root, selector: string): ParsedTokens {
  const tokens: ParsedTokens = {};
  
  root.walkRules(selector, (rule) => {
    rule.walkDecls((decl) => {
      if (decl.prop.startsWith('--')) {
        tokens[decl.prop] = decl.value.trim();
      }
    });
  });
  
  return tokens;
}

let darkModeTokens: ParsedTokens;

beforeAll(() => {
  const cssPath = join(__dirname, '../../src/index.css');
  const cssRoot = parseCSSFile(cssPath);
  darkModeTokens = extractTokensFromSelector(cssRoot, '.dark');
});

describe('Task 10: Dark Mode Implementation Verification', () => {
  it('should have all required dark mode tokens defined', () => {
    const requiredTokens = [
      '--background',
      '--foreground',
      '--primary',
      '--primary-foreground',
      '--muted-foreground',
      '--border',
      '--secondary',
      '--secondary-foreground',
      '--accent',
      '--accent-foreground',
      '--card',
      '--popover',
      '--sidebar',
      '--sidebar-primary'
    ];

    requiredTokens.forEach(token => {
      expect(darkModeTokens[token]).toBeDefined();
      expect(darkModeTokens[token]).not.toBe('');
    });
  });

  it('should meet WCAG AA contrast for foreground on background (≥4.5:1)', () => {
    const foreground = darkModeTokens['--foreground'];
    const background = darkModeTokens['--background'];
    
    const contrast = wcagContrast(foreground, background);
    
    console.log(`\n  Dark Mode - Foreground on Background:`);
    console.log(`    Foreground: ${foreground}`);
    console.log(`    Background: ${background}`);
    console.log(`    Contrast: ${contrast.toFixed(2)}:1`);
    console.log(`    Required: 4.5:1`);
    console.log(`    Status: ${contrast >= 4.5 ? '✓ PASS' : '✗ FAIL'}`);
    
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

  it('should meet WCAG AA contrast for primary-foreground on primary (≥4.5:1)', () => {
    const foreground = darkModeTokens['--primary-foreground'];
    const background = darkModeTokens['--primary'];
    
    const contrast = wcagContrast(foreground, background);
    
    console.log(`\n  Dark Mode - Primary Foreground on Primary:`);
    console.log(`    Foreground: ${foreground}`);
    console.log(`    Background: ${background}`);
    console.log(`    Contrast: ${contrast.toFixed(2)}:1`);
    console.log(`    Required: 4.5:1`);
    console.log(`    Status: ${contrast >= 4.5 ? '✓ PASS' : '✗ FAIL'}`);
    
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

  it('should meet WCAG AA contrast for border on background (≥3:1)', () => {
    const border = darkModeTokens['--border'];
    const background = darkModeTokens['--background'];
    
    const contrast = wcagContrast(border, background);
    
    console.log(`\n  Dark Mode - Border on Background:`);
    console.log(`    Border: ${border}`);
    console.log(`    Background: ${background}`);
    console.log(`    Contrast: ${contrast.toFixed(2)}:1`);
    console.log(`    Required: 3:1`);
    console.log(`    Status: ${contrast >= 3 ? '✓ PASS' : '✗ FAIL'}`);
    
    expect(contrast).toBeGreaterThanOrEqual(3);
  });

  it('should meet WCAG AA contrast for secondary-foreground on secondary (≥4.5:1)', () => {
    const foreground = darkModeTokens['--secondary-foreground'];
    const background = darkModeTokens['--secondary'];
    
    const contrast = wcagContrast(foreground, background);
    
    console.log(`\n  Dark Mode - Secondary Foreground on Secondary:`);
    console.log(`    Foreground: ${foreground}`);
    console.log(`    Background: ${background}`);
    console.log(`    Contrast: ${contrast.toFixed(2)}:1`);
    console.log(`    Required: 4.5:1`);
    console.log(`    Status: ${contrast >= 4.5 ? '✓ PASS' : '✗ FAIL'}`);
    
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

  it('should meet WCAG AA contrast for accent-foreground on accent (≥4.5:1)', () => {
    const foreground = darkModeTokens['--accent-foreground'];
    const background = darkModeTokens['--accent'];
    
    const contrast = wcagContrast(foreground, background);
    
    console.log(`\n  Dark Mode - Accent Foreground on Accent:`);
    console.log(`    Foreground: ${foreground}`);
    console.log(`    Background: ${background}`);
    console.log(`    Contrast: ${contrast.toFixed(2)}:1`);
    console.log(`    Required: 4.5:1`);
    console.log(`    Status: ${contrast >= 4.5 ? '✓ PASS' : '✗ FAIL'}`);
    
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

  it('should use OKLCH format for all color tokens', () => {
    const oklchRegex = /^oklch\([0-1](?:\.\d+)?\s+[\d.]+\s+[\d.]+(?:\s*\/\s*[\d.]+%?)?\)$|^var\(--[\w-]+\)$/;
    
    const colorTokens = Object.entries(darkModeTokens).filter(([key]) => 
      !key.includes('radius') && !key.includes('chart')
    );

    colorTokens.forEach(([key, value]) => {
      expect(value).toMatch(oklchRegex);
    });
  });
});
