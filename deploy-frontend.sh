#!/bin/bash

# LingoLocal Frontend Deployment Script
# Deploys the React frontend to S3 and invalidates CloudFront cache

set -e

echo "🚀 LingoLocal Frontend Deployment"
echo "=================================="

# Change to LingoLocal directory
cd "$(dirname "$0")"

# Check if AWS CLI is configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ AWS credentials not configured. Please run 'aws configure' first."
    exit 1
fi

echo "✅ AWS credentials verified"

# Get CDK outputs from infrastructure stack
echo ""
echo "📋 Fetching infrastructure outputs..."
cd infrastructure

STACK_NAME="LingoLocalStack"

# Check if stack exists
if ! aws cloudformation describe-stacks --stack-name "$STACK_NAME" &> /dev/null; then
    echo "❌ Stack '$STACK_NAME' not found. Please deploy the infrastructure first:"
    echo "   cd infrastructure && npm run deploy"
    exit 1
fi

# Get outputs
API_ENDPOINT=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='ApiEndpoint'].OutputValue" \
    --output text)

BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='WebsiteBucketName'].OutputValue" \
    --output text)

DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='CloudFrontDistributionId'].OutputValue" \
    --output text)

CLOUDFRONT_DOMAIN=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='CloudFrontDomainName'].OutputValue" \
    --output text)

if [ -z "$API_ENDPOINT" ] || [ -z "$BUCKET_NAME" ] || [ -z "$DISTRIBUTION_ID" ]; then
    echo "❌ Failed to retrieve stack outputs. Stack may not be fully deployed."
    exit 1
fi

echo "✅ Infrastructure outputs retrieved:"
echo "   API Endpoint: $API_ENDPOINT"
echo "   S3 Bucket: $BUCKET_NAME"
echo "   CloudFront Distribution: $DISTRIBUTION_ID"
echo "   CloudFront Domain: $CLOUDFRONT_DOMAIN"

# Go back to LingoLocal directory
cd ..

# Create .env file for build
echo ""
echo "📝 Creating environment configuration..."
cat > .env << EOF
VITE_API_BASE_URL=$API_ENDPOINT
VITE_COGNITO_REGION=us-east-1
EOF

echo "✅ Environment file created"

# Build the frontend
echo ""
echo "🔨 Building frontend..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Frontend build failed"
    exit 1
fi

if [ ! -d "dist" ]; then
    echo "❌ Build failed - dist directory not found"
    exit 1
fi

echo "✅ Frontend build complete"

# Deploy to S3
echo ""
echo "📤 Uploading to S3..."
aws s3 sync dist/ "s3://$BUCKET_NAME/" \
    --delete \
    --cache-control "public, max-age=31536000, immutable" \
    --exclude "index.html" \
    --exclude "offline.html"

# Upload HTML files with shorter cache
aws s3 cp dist/index.html "s3://$BUCKET_NAME/index.html" \
    --cache-control "public, max-age=0, must-revalidate" \
    --content-type "text/html"

if [ -f "dist/offline.html" ]; then
    aws s3 cp dist/offline.html "s3://$BUCKET_NAME/offline.html" \
        --cache-control "public, max-age=0, must-revalidate" \
        --content-type "text/html"
fi

echo "✅ Files uploaded to S3"

# Invalidate CloudFront cache
echo ""
echo "🔄 Invalidating CloudFront cache..."
INVALIDATION_ID=$(aws cloudfront create-invalidation \
    --distribution-id "$DISTRIBUTION_ID" \
    --paths "/*" \
    --query "Invalidation.Id" \
    --output text)

echo "✅ CloudFront invalidation created: $INVALIDATION_ID"

# Wait for invalidation to complete (optional)
echo ""
echo "⏳ Waiting for CloudFront invalidation to complete..."
aws cloudfront wait invalidation-completed \
    --distribution-id "$DISTRIBUTION_ID" \
    --id "$INVALIDATION_ID"

echo "✅ CloudFront cache invalidated"

# Display deployment summary
echo ""
echo "🎉 Deployment Complete!"
echo "======================="
echo ""
echo "Your application is now live at:"
echo "🌐 https://$CLOUDFRONT_DOMAIN"
echo ""
echo "API Endpoint: $API_ENDPOINT"
echo ""
echo "Note: It may take a few minutes for CloudFront to fully propagate the changes."
echo ""
