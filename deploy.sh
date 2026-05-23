#!/bin/bash

# Complete deployment script for LingoLocal

set -e

# Check if we're in the LingoLocal directory
if [ ! -f "build-lambdas.sh" ]; then
    echo "❌ Error: Must run from LingoLocal directory"
    exit 1
fi

# Make build-lambdas.sh executable
chmod +x build-lambdas.sh

echo "=== LingoLocal Deployment Script ==="
echo ""

# Step 1: Build Lambda functions
echo "Step 1: Building Lambda Functions..."
echo "--------------------------------------"
./build-lambdas.sh
echo ""

# Step 2: Build infrastructure
echo "Step 2: Building Infrastructure..."
echo "--------------------------------------"
cd infrastructure
npm run build
echo "✓ Infrastructure built"
echo ""

# Step 3: Deploy with CDK
echo "Step 3: Deploying to AWS..."
echo "--------------------------------------"
npx cdk deploy --require-approval never

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "To test your deployment, run:"
echo "  cd infrastructure"
echo "  ./test-deployment.sh <API_ENDPOINT>"
echo ""
echo "To view logs, run:"
echo "  ./check-logs.sh"
