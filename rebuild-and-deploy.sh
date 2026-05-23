#!/bin/bash

# Complete rebuild and redeploy script

set -e

echo "=== Cleaning and Rebuilding All Lambdas ==="
echo ""

cd lambda

# Clean and rebuild Translation Lambda
echo "Rebuilding Translation Lambda..."
cd translate
npm run build
echo "✓ Translation Lambda rebuilt"
echo ""

# Clean and rebuild Cultural Analysis Lambda
echo "Rebuilding Cultural Analysis Lambda..."
cd ../cultural-analysis
npm run build
echo "✓ Cultural Analysis Lambda rebuilt"
echo ""

# Clean and rebuild History Lambda
echo "Rebuilding History Lambda..."
cd ../history
npm run build
echo "✓ History Lambda rebuilt"
echo ""

# Clean and rebuild Cleanup Lambda
echo "Rebuilding Cleanup Lambda..."
cd ../cleanup
npm run build
echo "✓ Cleanup Lambda rebuilt"
echo ""

# Clean and rebuild Acknowledgment Lambda
echo "Rebuilding Acknowledgment Lambda..."
cd ../acknowledgment
npm run build
echo "✓ Acknowledgment Lambda rebuilt"
echo ""

# Clean and rebuild Feedback Lambda
echo "Rebuilding Feedback Lambda..."
cd ../feedback
npm run build
echo "✓ Feedback Lambda rebuilt"
echo ""

cd ../..

echo "=== All Lambdas Rebuilt Successfully ==="
echo ""
echo "=== Deploying to AWS ==="
echo ""

cd infrastructure
npx cdk deploy --force

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "Test with: ./test-deployment.sh https://YOUR_API_ENDPOINT"
