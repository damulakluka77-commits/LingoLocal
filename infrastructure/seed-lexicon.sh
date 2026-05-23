#!/bin/bash

# Seed Nigerian Cultural Lexicon Script
# This script seeds the DynamoDB Cultural Lexicon table with Nigerian cultural data

set -e  # Exit on error

echo "🌍 Nigerian Cultural Lexicon Seeding Script"
echo "==========================================="
echo ""

# Check if we're in the infrastructure directory
if [ ! -f "seed-nigerian-lexicon.ts" ]; then
    echo "❌ Error: seed-nigerian-lexicon.ts not found"
    echo "   Please run this script from the infrastructure directory"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Check AWS credentials
echo "🔐 Checking AWS credentials..."
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo "❌ Error: AWS credentials not configured"
    echo "   Please run: aws configure"
    exit 1
fi

AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)

# Try to detect region from deployed stack
STACK_REGION=$(aws cloudformation describe-stacks --stack-name LingoLocalStack --query 'Stacks[0].StackId' --output text 2>/dev/null | cut -d: -f4)

if [ -n "$STACK_REGION" ]; then
    AWS_REGION=${AWS_REGION:-$STACK_REGION}
    echo "✅ Detected stack in region: $STACK_REGION"
else
    AWS_REGION=${AWS_REGION:-us-east-1}
fi

echo "✅ AWS Account: $AWS_ACCOUNT"
echo "✅ AWS Region: $AWS_REGION"
echo ""

# Check if table exists
TABLE_NAME=${CULTURAL_LEXICON_TABLE:-lingolocal-cultural-lexicon}
echo "🔍 Checking if table '$TABLE_NAME' exists..."

if aws dynamodb describe-table --table-name "$TABLE_NAME" --region "$AWS_REGION" > /dev/null 2>&1; then
    echo "✅ Table found: $TABLE_NAME"
else
    echo "❌ Error: Table '$TABLE_NAME' not found"
    echo "   Please deploy the CDK stack first: npm run deploy"
    exit 1
fi

echo ""
echo "🚀 Starting seeding process..."
echo ""

# Run the seeding script
CULTURAL_LEXICON_TABLE=$TABLE_NAME AWS_REGION=$AWS_REGION npm run seed:nigerian-lexicon

echo ""
echo "✅ Seeding completed successfully!"
echo ""
echo "📊 Next steps:"
echo "   1. Verify data in AWS Console: https://console.aws.amazon.com/dynamodb"
echo "   2. Test the Cultural Analysis Lambda with Nigerian phrases"
echo "   3. Check the application for Nigerian cultural context cards"
