#!/bin/bash

# Environment Variable Validation Script
# This script validates that all required environment variables are properly configured

set -e

echo "🔍 LingoLocal Environment Validation"
echo "===================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${RED}✗ .env file not found${NC}"
    echo "  Please copy .env.example to .env and configure it"
    exit 1
fi

echo -e "${GREEN}✓ .env file exists${NC}"
echo ""

# Load .env file
export $(cat .env | grep -v '^#' | xargs)

# Validation functions
check_required() {
    local var_name=$1
    local var_value=${!var_name}
    
    if [ -z "$var_value" ]; then
        echo -e "${RED}✗ $var_name is not set${NC}"
        return 1
    else
        echo -e "${GREEN}✓ $var_name is configured${NC}"
        return 0
    fi
}

check_optional() {
    local var_name=$1
    local var_value=${!var_name}
    local default_value=$2
    
    if [ -z "$var_value" ]; then
        echo -e "${YELLOW}⚠ $var_name not set (will use default: $default_value)${NC}"
    else
        echo -e "${GREEN}✓ $var_name is configured: $var_value${NC}"
    fi
}

check_url() {
    local var_name=$1
    local var_value=${!var_name}
    
    if [[ ! $var_value =~ ^https?:// ]]; then
        echo -e "${RED}✗ $var_name must be a valid URL (http:// or https://)${NC}"
        return 1
    else
        echo -e "${GREEN}✓ $var_name is a valid URL${NC}"
        return 0
    fi
}

# Track validation status
VALIDATION_FAILED=0

echo "Required Variables:"
echo "-------------------"

# Check required variables
check_required "VITE_API_BASE_URL" || VALIDATION_FAILED=1
if [ $VALIDATION_FAILED -eq 0 ]; then
    check_url "VITE_API_BASE_URL" || VALIDATION_FAILED=1
fi

echo ""
echo "Optional Variables:"
echo "-------------------"

# Check optional variables
check_optional "VITE_COGNITO_USER_POOL_ID" "none"
check_optional "VITE_COGNITO_CLIENT_ID" "none"
check_optional "VITE_COGNITO_REGION" "us-east-1"
check_optional "VITE_ENABLE_OFFLINE_MODE" "true"
check_optional "VITE_ENABLE_PWA" "true"
check_optional "VITE_ENABLE_SPEECH_INPUT" "true"
check_optional "VITE_DEBUG_MODE" "false"
check_optional "VITE_MOCK_API" "false"

echo ""
echo "API Connectivity Test:"
echo "----------------------"

# Test API endpoint if curl is available
if command -v curl &> /dev/null; then
    echo "Testing API endpoint..."
    
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" \
        -X POST "$VITE_API_BASE_URL/translations" \
        -H "Content-Type: application/json" \
        -d '{"text":"test","sourceLanguage":"en","targetLanguage":"es"}' \
        --max-time 10 || echo "000")
    
    if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "400" ]; then
        echo -e "${GREEN}✓ API endpoint is reachable (HTTP $HTTP_CODE)${NC}"
    elif [ "$HTTP_CODE" = "000" ]; then
        echo -e "${YELLOW}⚠ Could not reach API endpoint (timeout or connection error)${NC}"
    else
        echo -e "${YELLOW}⚠ API endpoint returned HTTP $HTTP_CODE${NC}"
    fi
else
    echo -e "${YELLOW}⚠ curl not available, skipping API connectivity test${NC}"
fi

echo ""
echo "AWS Configuration:"
echo "------------------"

# Check AWS CLI configuration
if command -v aws &> /dev/null; then
    AWS_REGION=$(aws configure get region 2>/dev/null || echo "not configured")
    echo "AWS CLI Region: $AWS_REGION"
    
    # Check if credentials are configured
    if aws sts get-caller-identity &> /dev/null; then
        echo -e "${GREEN}✓ AWS credentials are configured${NC}"
    else
        echo -e "${YELLOW}⚠ AWS credentials not configured (required for deployment)${NC}"
    fi
else
    echo -e "${YELLOW}⚠ AWS CLI not installed${NC}"
fi

echo ""
echo "===================================="

if [ $VALIDATION_FAILED -eq 1 ]; then
    echo -e "${RED}❌ Validation failed - please fix the errors above${NC}"
    exit 1
else
    echo -e "${GREEN}✅ All validations passed!${NC}"
    echo ""
    echo "Next steps:"
    echo "  1. Run 'npm run dev' to start the development server"
    echo "  2. Visit http://localhost:5173 in your browser"
    exit 0
fi
