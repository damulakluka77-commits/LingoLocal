#!/usr/bin/env node
/**
 * Post-build script to fix Lambda Layer import paths
 * Converts relative layer paths to /opt/nodejs paths for Lambda runtime
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');

function fixImportsInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // Fix require statements
  const requirePattern = /require\(["']\.\.\/layers\/shared-utils\/nodejs\/([^"']+)["']\)/g;
  if (requirePattern.test(content)) {
    content = content.replace(requirePattern, 'require("/opt/nodejs/$1")');
    modified = true;
  }

  // Fix import statements (if any ES modules)
  const importPattern = /from ["']\.\.\/layers\/shared-utils\/nodejs\/([^"']+)["']/g;
  if (importPattern.test(content)) {
    content = content.replace(importPattern, 'from "/opt/nodejs/$1"');
    modified = true;
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✓ Fixed imports in ${path.relative(distDir, filePath)}`);
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      walkDir(filePath);
    } else if (file.endsWith('.js')) {
      fixImportsInFile(filePath);
    }
  }
}

console.log('Fixing Lambda Layer import paths...');
walkDir(distDir);
console.log('Done!');
