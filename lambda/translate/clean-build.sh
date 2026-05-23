#!/bin/bash

# Clean and rebuild translate Lambda

set -e

echo "Cleaning dist directory..."
rm -rf dist

echo "Building TypeScript..."
npx tsc

echo "Fixing layer imports..."
node fix-layer-imports.js

echo ""
echo "Build complete! Checking structure..."
echo ""
echo "Files in dist:"
find dist -type f -name "*.js" | grep -v node_modules | head -20

echo ""
echo "✓ Translation Lambda built successfully"
