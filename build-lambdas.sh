#!/usr/bin/bash

# Build all Lambda functions

set -e

# Check if we're in the LingoLocal directory
if [ ! -d "lambda" ]; then
    echo "❌ Error: Must run from LingoLocal directory"
    exit 1
fi

echo "=== Building Lambda Functions ==="
echo ""

# Build Translation Lambda
echo "Building Translation Lambda..."
cd lambda/translate
npm run build
echo "✓ Translation Lambda built"
echo ""

# Build Cultural Analysis Lambda
echo "Building Cultural Analysis Lambda..."
cd ../cultural-analysis
npm run build
echo "✓ Cultural Analysis Lambda built"
echo ""

# Build History Lambda
echo "Building History Lambda..."
cd ../history
npm run build
echo "✓ History Lambda built"
echo ""

# Build Cleanup Lambda
echo "Building Cleanup Lambda..."
cd ../cleanup
npm install
npm run build
echo "✓ Cleanup Lambda built"
echo ""

# Build Acknowledgment Lambda
echo "Building Acknowledgment Lambda..."
cd ../acknowledgment
npm install
npm run build
echo "✓ Acknowledgment Lambda built"
echo ""

# Build Feedback Lambda
echo "Building Feedback Lambda..."
cd ../feedback
npm install
npm run build
echo "✓ Feedback Lambda built"
echo ""

cd ../..

echo "=== All Lambda Functions Built Successfully ==="
echo ""
echo "JavaScript files are now in dist/ directories"
echo "Now you can deploy with: cd infrastructure && npx cdk deploy"
