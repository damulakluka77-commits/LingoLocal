#!/bin/bash

# Build script for LingoLocal Shared Utils Lambda Layer
# This script compiles TypeScript to JavaScript for the Lambda layer

set -e

echo "Building LingoLocal Shared Utils Lambda Layer..."

cd nodejs

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

# Clean previous build
echo "Cleaning previous build..."
npm run clean 2>/dev/null || true

# Compile TypeScript
echo "Compiling TypeScript..."
npm run build

# Remove development dependencies
echo "Removing development dependencies..."
rm -rf node_modules

echo "Build complete!"
echo ""
echo "Layer structure:"
ls -la

echo ""
echo "The layer is ready for deployment via CDK."
echo "CDK will package the nodejs/ directory as the Lambda layer."
