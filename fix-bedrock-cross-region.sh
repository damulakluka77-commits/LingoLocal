#!/bin/bash
set -e

echo "=== Fixing Bedrock Cross-Region Issue ==="
echo ""

echo "Step 1: Reverting region changes..."
cd lambda/translate/services

# Revert the model ID back to use a working region (us-east-1)
sed -i 's|eu-central-1|us-east-1|g' bedrock.service.ts

echo "✓ Updated Bedrock service to use us-east-1"
echo ""

echo "Step 2: Updating Bedrock client to use cross-region calls..."
# Update the BedrockService constructor to explicitly use us-east-1
sed -i 's|region: process.env.AWS_REGION|region: "us-east-1"|' bedrock.service.ts

echo "✓ Configured Bedrock client for cross-region calls"
echo ""

echo "Step 3: Rebuilding and deploying to eu-north-1..."
cd ..
npm run build

cd ../..
export AWS_DEFAULT_REGION=eu-north-1
./deploy.sh

echo ""
echo "=== Fix Complete ==="
echo "Infrastructure stays in eu-north-1, but Bedrock calls go to us-east-1"
echo "Test the translation endpoint again."
