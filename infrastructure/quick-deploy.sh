#!/bin/bash

# Quick Deploy Script for LingoLocal Infrastructure
# This script handles the complete deployment workflow

set -e  # Exit on error

echo "🚀 LingoLocal Infrastructure Quick Deploy"
echo "=========================================="
echo ""

# Check if we're in the infrastructure directory
if [ ! -f "lib/lingolocal-stack.ts" ]; then
    echo "❌ Error: Not in infrastructure directory"
    echo "   Please run: cd LingoLocal/infrastructure"
    exit 1
fi

# Check AWS credentials
echo "🔐 Checking AWS credentials..."
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo "❌ Error: AWS credentials not configured"
    echo "   Please run: aws configure"
    exit 1
fi

AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=${AWS_REGION:-eu-north-1}
echo "✅ AWS Account: $AWS_ACCOUNT"
echo "✅ AWS Region: $AWS_REGION"
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Check if CDK is bootstrapped
echo "🔍 Checking CDK bootstrap status..."
BOOTSTRAP_STACK="CDKToolkit"
if aws cloudformation describe-stacks --stack-name "$BOOTSTRAP_STACK" --region "$AWS_REGION" > /dev/null 2>&1; then
    echo "✅ CDK is already bootstrapped"
else
    echo "⚠️  CDK not bootstrapped in this account/region"
    echo ""
    read -p "Would you like to bootstrap CDK now? (y/n) " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🔧 Bootstrapping CDK..."
        npx cdk bootstrap aws://$AWS_ACCOUNT/$AWS_REGION
        echo "✅ Bootstrap complete"
    else
        echo "❌ Cannot proceed without CDK bootstrap"
        echo "   Run manually: npx cdk bootstrap aws://$AWS_ACCOUNT/$AWS_REGION"
        exit 1
    fi
fi
echo ""

# Build the stack
echo "🔨 Building CDK stack..."
npm run build
echo "✅ Build complete"
echo ""

# Check if stack already exists
STACK_NAME="LingoLocalStack"
if aws cloudformation describe-stacks --stack-name "$STACK_NAME" --region "$AWS_REGION" > /dev/null 2>&1; then
    echo "ℹ️  Stack '$STACK_NAME' already exists"
    echo ""
    read -p "Would you like to update it? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "⏭️  Skipping deployment"
        echo ""
        # Check if tables exist
        if aws dynamodb describe-table --table-name "lingolocal-cultural-lexicon" --region "$AWS_REGION" > /dev/null 2>&1; then
            echo "✅ Tables already exist, proceeding to seeding..."
            ./seed-lexicon.sh
        fi
        exit 0
    fi
fi

# Deploy the stack
echo "🚀 Deploying CDK stack..."
echo "   This may take 5-10 minutes..."
echo ""
npx cdk deploy --require-approval never

echo ""
echo "✅ Deployment complete!"
echo ""

# Verify tables were created
echo "🔍 Verifying DynamoDB tables..."
TABLES=$(aws dynamodb list-tables --region "$AWS_REGION" --query "TableNames" --output text)
if [[ $TABLES == *"lingolocal-cultural-lexicon"* ]]; then
    echo "✅ Tables created successfully:"
    echo "$TABLES" | tr '\t' '\n' | grep lingolocal | sed 's/^/   - /'
else
    echo "⚠️  Warning: Tables not found"
    echo "   Please check CloudFormation console for errors"
    exit 1
fi

echo ""
echo "📊 Stack Outputs:"
aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$AWS_REGION" \
    --query "Stacks[0].Outputs[*].[OutputKey,OutputValue]" \
    --output text | sed 's/^/   /'

echo ""
echo "🌱 Now seeding Nigerian Cultural Lexicon..."
echo ""
./seed-lexicon.sh

echo ""
echo "🎉 Complete deployment finished!"
echo ""
echo "📋 Next steps:"
echo "   1. Save the API endpoint from outputs above"
echo "   2. Update frontend .env file with API endpoint"
echo "   3. Deploy frontend: cd .. && npm run build"
echo "   4. Test the application"
