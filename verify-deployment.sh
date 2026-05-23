#!/bin/bash

# LingoLocal Deployment Verification Script
# Verifies all AWS services are operational

set -e

echo "🔍 LingoLocal Deployment Verification"
echo "======================================"

# Change to LingoLocal directory
cd "$(dirname "$0")"

# Check if AWS CLI is configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ AWS credentials not configured"
    exit 1
fi

echo "✅ AWS credentials verified"

# Get stack outputs
echo ""
echo "📋 Fetching stack information..."
cd infrastructure

STACK_NAME="LingoLocalStack"

# Check if stack exists
if ! aws cloudformation describe-stacks --stack-name "$STACK_NAME" &> /dev/null; then
    echo "❌ Stack '$STACK_NAME' not found"
    exit 1
fi

# Get stack status
STACK_STATUS=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].StackStatus" \
    --output text)

echo "Stack Status: $STACK_STATUS"

if [[ "$STACK_STATUS" != "CREATE_COMPLETE" && "$STACK_STATUS" != "UPDATE_COMPLETE" ]]; then
    echo "❌ Stack is not in a healthy state: $STACK_STATUS"
    exit 1
fi

echo "✅ Stack is healthy"

# Get outputs
API_ENDPOINT=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='ApiEndpoint'].OutputValue" \
    --output text)

TRANSLATIONS_TABLE=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='TranslationsTableName'].OutputValue" \
    --output text)

LEXICON_TABLE=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='CulturalLexiconTableName'].OutputValue" \
    --output text)

USERS_TABLE=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='UsersTableName'].OutputValue" \
    --output text)

USER_POOL_ID=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" \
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

echo ""
echo "📊 Service Verification"
echo "======================="

# 1. Verify DynamoDB Tables
echo ""
echo "1️⃣  Verifying DynamoDB Tables..."

if [ -n "$TRANSLATIONS_TABLE" ]; then
    TABLE_STATUS=$(aws dynamodb describe-table \
        --table-name "$TRANSLATIONS_TABLE" \
        --query "Table.TableStatus" \
        --output text 2>/dev/null || echo "NOT_FOUND")
    
    if [ "$TABLE_STATUS" = "ACTIVE" ]; then
        echo "   ✅ Translations Table: $TRANSLATIONS_TABLE (ACTIVE)"
    else
        echo "   ❌ Translations Table: $TRANSLATIONS_TABLE ($TABLE_STATUS)"
    fi
else
    echo "   ❌ Translations Table: Not found in stack outputs"
fi

if [ -n "$LEXICON_TABLE" ]; then
    TABLE_STATUS=$(aws dynamodb describe-table \
        --table-name "$LEXICON_TABLE" \
        --query "Table.TableStatus" \
        --output text 2>/dev/null || echo "NOT_FOUND")
    
    if [ "$TABLE_STATUS" = "ACTIVE" ]; then
        echo "   ✅ Cultural Lexicon Table: $LEXICON_TABLE (ACTIVE)"
    else
        echo "   ❌ Cultural Lexicon Table: $LEXICON_TABLE ($TABLE_STATUS)"
    fi
else
    echo "   ❌ Cultural Lexicon Table: Not found in stack outputs"
fi

if [ -n "$USERS_TABLE" ]; then
    TABLE_STATUS=$(aws dynamodb describe-table \
        --table-name "$USERS_TABLE" \
        --query "Table.TableStatus" \
        --output text 2>/dev/null || echo "NOT_FOUND")
    
    if [ "$TABLE_STATUS" = "ACTIVE" ]; then
        echo "   ✅ Users Table: $USERS_TABLE (ACTIVE)"
    else
        echo "   ❌ Users Table: $USERS_TABLE ($TABLE_STATUS)"
    fi
else
    echo "   ❌ Users Table: Not found in stack outputs"
fi

# 2. Verify Lambda Functions
echo ""
echo "2️⃣  Verifying Lambda Functions..."

LAMBDA_FUNCTIONS=(
    "lingolocal-translation"
    "lingolocal-cultural-analysis"
    "lingolocal-history"
    "lingolocal-feedback"
    "lingolocal-acknowledgment"
    "lingolocal-cleanup"
)

for FUNCTION_NAME in "${LAMBDA_FUNCTIONS[@]}"; do
    FUNCTION_STATE=$(aws lambda get-function \
        --function-name "$FUNCTION_NAME" \
        --query "Configuration.State" \
        --output text 2>/dev/null || echo "NOT_FOUND")
    
    if [ "$FUNCTION_STATE" = "Active" ]; then
        echo "   ✅ Lambda: $FUNCTION_NAME (Active)"
    else
        echo "   ❌ Lambda: $FUNCTION_NAME ($FUNCTION_STATE)"
    fi
done

# 3. Verify API Gateway
echo ""
echo "3️⃣  Verifying API Gateway..."

if [ -n "$API_ENDPOINT" ]; then
    # Extract API ID from endpoint
    API_ID=$(echo "$API_ENDPOINT" | sed -n 's/.*\/\/\([^.]*\).*/\1/p')
    
    if [ -n "$API_ID" ]; then
        API_STATUS=$(aws apigatewayv2 get-api \
            --api-id "$API_ID" \
            --query "ApiEndpoint" \
            --output text 2>/dev/null || echo "NOT_FOUND")
        
        if [ "$API_STATUS" != "NOT_FOUND" ]; then
            echo "   ✅ API Gateway: $API_ENDPOINT"
            echo "   Testing API health..."
            
            # Test API endpoint (expect 404 or 400, not connection error)
            HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$API_ENDPOINT" || echo "000")
            
            if [ "$HTTP_CODE" != "000" ]; then
                echo "   ✅ API is reachable (HTTP $HTTP_CODE)"
            else
                echo "   ⚠️  API connection failed"
            fi
        else
            echo "   ❌ API Gateway: Not accessible"
        fi
    else
        echo "   ❌ Could not extract API ID from endpoint"
    fi
else
    echo "   ❌ API Gateway: Not found in stack outputs"
fi

# 4. Verify Cognito User Pool
echo ""
echo "4️⃣  Verifying Cognito User Pool..."

if [ -n "$USER_POOL_ID" ]; then
    POOL_STATUS=$(aws cognito-idp describe-user-pool \
        --user-pool-id "$USER_POOL_ID" \
        --query "UserPool.Status" \
        --output text 2>/dev/null || echo "NOT_FOUND")
    
    if [ "$POOL_STATUS" = "Enabled" ] || [ "$POOL_STATUS" = "ENABLED" ]; then
        echo "   ✅ Cognito User Pool: $USER_POOL_ID (Enabled)"
    else
        echo "   ❌ Cognito User Pool: $USER_POOL_ID ($POOL_STATUS)"
    fi
else
    echo "   ❌ Cognito User Pool: Not found in stack outputs"
fi

# 5. Verify S3 Bucket
echo ""
echo "5️⃣  Verifying S3 Bucket..."

if [ -n "$BUCKET_NAME" ]; then
    if aws s3 ls "s3://$BUCKET_NAME" &> /dev/null; then
        FILE_COUNT=$(aws s3 ls "s3://$BUCKET_NAME" --recursive | wc -l)
        echo "   ✅ S3 Bucket: $BUCKET_NAME ($FILE_COUNT files)"
    else
        echo "   ❌ S3 Bucket: $BUCKET_NAME (Not accessible)"
    fi
else
    echo "   ❌ S3 Bucket: Not found in stack outputs"
fi

# 6. Verify CloudFront Distribution
echo ""
echo "6️⃣  Verifying CloudFront Distribution..."

if [ -n "$DISTRIBUTION_ID" ]; then
    DIST_STATUS=$(aws cloudfront get-distribution \
        --id "$DISTRIBUTION_ID" \
        --query "Distribution.Status" \
        --output text 2>/dev/null || echo "NOT_FOUND")
    
    if [ "$DIST_STATUS" = "Deployed" ]; then
        echo "   ✅ CloudFront Distribution: $DISTRIBUTION_ID (Deployed)"
        echo "   🌐 Website URL: https://$CLOUDFRONT_DOMAIN"
        
        # Test CloudFront endpoint
        echo "   Testing website accessibility..."
        HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "https://$CLOUDFRONT_DOMAIN" || echo "000")
        
        if [ "$HTTP_CODE" = "200" ]; then
            echo "   ✅ Website is accessible (HTTP $HTTP_CODE)"
        elif [ "$HTTP_CODE" = "403" ] || [ "$HTTP_CODE" = "404" ]; then
            echo "   ⚠️  Website returned HTTP $HTTP_CODE (may need content deployment)"
        else
            echo "   ⚠️  Website connection issue (HTTP $HTTP_CODE)"
        fi
    else
        echo "   ❌ CloudFront Distribution: $DISTRIBUTION_ID ($DIST_STATUS)"
    fi
else
    echo "   ❌ CloudFront Distribution: Not found in stack outputs"
fi

# Summary
echo ""
echo "📝 Verification Summary"
echo "======================"
echo ""
echo "Infrastructure:"
echo "  • Stack Status: $STACK_STATUS"
echo "  • API Endpoint: $API_ENDPOINT"
echo "  • Website URL: https://$CLOUDFRONT_DOMAIN"
echo ""
echo "Services:"
echo "  • DynamoDB Tables: 3 tables"
echo "  • Lambda Functions: 5 functions"
echo "  • API Gateway: HTTP API"
echo "  • Cognito: User Pool"
echo "  • S3: Website bucket"
echo "  • CloudFront: HTTPS distribution"
echo ""
echo "✅ Deployment verification complete!"
echo ""
echo "Next steps:"
echo "  1. Deploy frontend: ./deploy-frontend.sh"
echo "  2. Access application: https://$CLOUDFRONT_DOMAIN"
echo "  3. Test with real AWS services"
echo ""
