#!/bin/bash

# LingoLocal Backend Deployment Verification Script
# This script tests the deployed AWS infrastructure

set -e

echo "=== LingoLocal Backend Deployment Verification ==="
echo ""

# Check if API_ENDPOINT is provided
if [ -z "$1" ]; then
    echo "Usage: ./test-deployment.sh <API_ENDPOINT>"
    echo "Example: ./test-deployment.sh https://abc123.execute-api.us-east-1.amazonaws.com"
    exit 1
fi

API_ENDPOINT=$1

echo "Testing API Endpoint: $API_ENDPOINT"
echo ""

# Test 1: Translation endpoint
echo "Test 1: POST /translations"
echo "Sending translation request..."
TRANSLATION_RESPONSE=$(curl -s -X POST "${API_ENDPOINT}/translations" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello world",
    "sourceLanguage": "en",
    "targetLanguage": "es",
    "userId": "test-user"
  }')

echo "Response:"
echo "$TRANSLATION_RESPONSE" | jq '.' 2>/dev/null || echo "$TRANSLATION_RESPONSE"
echo ""

# Extract translation ID if available
TRANSLATION_ID=$(echo "$TRANSLATION_RESPONSE" | jq -r '.translation.id' 2>/dev/null || echo "")

# Test 2: History endpoint
echo "Test 2: GET /history"
echo "Fetching translation history..."
HISTORY_RESPONSE=$(curl -s -X GET "${API_ENDPOINT}/history?userId=test-user")

echo "Response:"
echo "$HISTORY_RESPONSE" | jq '.' 2>/dev/null || echo "$HISTORY_RESPONSE"
echo ""

# Test 3: Delete endpoint (if we have a translation ID)
if [ ! -z "$TRANSLATION_ID" ] && [ "$TRANSLATION_ID" != "null" ]; then
    echo "Test 3: DELETE /translations/${TRANSLATION_ID}"
    echo "Deleting translation..."
    DELETE_RESPONSE=$(curl -s -X DELETE "${API_ENDPOINT}/translations/${TRANSLATION_ID}?userId=test-user")
    
    echo "Response:"
    echo "$DELETE_RESPONSE" | jq '.' 2>/dev/null || echo "$DELETE_RESPONSE"
    echo ""
else
    echo "Test 3: SKIPPED (no translation ID available)"
    echo ""
fi

# Test 4: Verify DynamoDB tables
echo "Test 4: Verify DynamoDB Tables"
echo "Checking if tables exist..."

TABLES=("lingolocal-translations" "lingolocal-cultural-lexicon" "lingolocal-users")

for TABLE in "${TABLES[@]}"; do
    if aws dynamodb describe-table --table-name "$TABLE" &>/dev/null; then
        echo "✓ Table $TABLE exists"
    else
        echo "✗ Table $TABLE not found"
    fi
done
echo ""

# Test 5: Check Lambda functions
echo "Test 5: Verify Lambda Functions"
echo "Checking if Lambda functions exist..."

FUNCTIONS=("lingolocal-translation" "lingolocal-cultural-analysis" "lingolocal-history")

for FUNCTION in "${FUNCTIONS[@]}"; do
    if aws lambda get-function --function-name "$FUNCTION" &>/dev/null; then
        echo "✓ Function $FUNCTION exists"
    else
        echo "✗ Function $FUNCTION not found"
    fi
done
echo ""

echo "=== Verification Complete ==="
echo ""
echo "To view Lambda logs, run:"
echo "  aws logs tail /aws/lambda/lingolocal-translation --follow"
echo "  aws logs tail /aws/lambda/lingolocal-cultural-analysis --follow"
echo "  aws logs tail /aws/lambda/lingolocal-history --follow"
