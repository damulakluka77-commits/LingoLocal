#!/bin/bash

set -e

echo "=== Fixing Translate Lambda Module Resolution Issue ==="
echo ""

# Navigate to translate Lambda directory
cd lambda/translate

echo "Step 1: Removing rootDir from tsconfig.json..."
# Overwrite tsconfig.json with correct content (no rootDir)
cat > tsconfig.json << 'TSCONFIG'
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "outDir": "./dist"
  },
  "include": ["*.ts", "services/**/*.ts", "../shared/**/*.ts"],
  "exclude": ["node_modules", "*.js"]
}
TSCONFIG
echo "✓ rootDir removed from tsconfig.json"
echo ""

echo "Step 2: Cleaning up old compiled files..."
# Remove compiled .js files from root-level directories
if ls services/*.js 1> /dev/null 2>&1; then
    rm -f services/*.js
    echo "✓ Removed .js files from services/"
else
    echo "✓ No .js files in services/ to remove"
fi

if ls shared/*.js 1> /dev/null 2>&1; then
    rm -f shared/*.js
    echo "✓ Removed .js files from shared/"
else
    echo "✓ No .js files in shared/ to remove"
fi

# Remove the translate subdirectory (old build artifact)
if [ -d "translate" ]; then
    rm -rf translate/
    echo "✓ Removed translate/ subdirectory"
else
    echo "✓ No translate/ subdirectory to remove"
fi
echo ""

echo "Step 3: Rebuilding translate Lambda..."
npm run build
echo "✓ Build completed"
echo ""

echo "Step 4: Verifying build output..."
if [ -f "dist/index.js" ]; then
    echo "✓ dist/index.js exists"
else
    echo "✗ ERROR: dist/index.js not found!"
    exit 1
fi

if [ -d "dist/services" ]; then
    echo "✓ dist/services/ directory exists"
else
    echo "✗ ERROR: dist/services/ not found!"
    exit 1
fi

if ls services/*.js 1> /dev/null 2>&1; then
    echo "✗ WARNING: .js files still exist in services/"
else
    echo "✓ No .js files in root-level services/"
fi

if [ -d "translate" ]; then
    echo "✗ WARNING: translate/ subdirectory still exists"
else
    echo "✓ No translate/ subdirectory"
fi
echo ""

echo "Step 5: Deploying to AWS..."
cd ../../
./deploy.sh

echo ""
echo "=== Fix Complete ==="
echo "The translate Lambda has been fixed and deployed."
echo "Test the translation endpoint to verify it works."
