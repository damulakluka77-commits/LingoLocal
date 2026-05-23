# Integration Tests for Deployed Translation Service

This directory contains integration tests that verify the deployed Lambda function works correctly in the AWS environment.

## Prerequisites

1. **Deployed Infrastructure**: The CDK stack must be deployed to AWS
2. **Environment Variables**: Required environment variables must be set
3. **AWS Credentials**: Valid AWS credentials with permissions to:
   - Invoke Lambda functions
   - Read CloudWatch Logs
   - Describe Lambda configurations

## Required Environment Variables

Create a `.env` file in the project root with the following variables:

```bash
# API Gateway endpoint (from CDK deployment output)
VITE_API_BASE_URL=https://your-api-id.execute-api.eu-north-1.amazonaws.com

# AWS Configuration
AWS_REGION=eu-north-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# Lambda Function Name (from CDK deployment)
LAMBDA_FUNCTION_NAME=LingoLocalStack-TranslateFunction
```

## Running Integration Tests

### Install Dependencies

First, install the required AWS SDK packages:

```bash
cd lambda/translate
npm install
cd ../..
```

### Run All Integration Tests

```bash
npm run test:integration
```

### Run Integration Tests in Watch Mode

```bash
npm run test:integration:watch
```

### Run Specific Test Suites

```bash
# Run only translation completion time tests
npm run test:integration -- -t "Translation Completion Time"

# Run only CloudWatch logs verification tests
npm run test:integration -- -t "CloudWatch Logs Verification"

# Run only error message tests
npm run test:integration -- -t "Error Message Clarity"
```

## Test Coverage

The integration tests verify the following requirements:

### Requirement 2.1: Translation Completion Time
- ✓ Translation requests complete within 5-10 seconds
- ✓ Multiple concurrent requests handled efficiently
- ✓ Rapid sequential requests processed correctly

### Requirement 2.2: Retry Attempt Limits
- ✓ Maximum 3 frontend retry attempts
- ✓ No cascading retry logic (12-15 attempts)

### Requirement 2.3: Successful Translation Response
- ✓ Translated text returned (not NULL or ERROR)
- ✓ Translation metadata included (id, confidence, languages)
- ✓ Cultural cards and sensitivity alerts included

### Requirement 2.4: Error Message Clarity
- ✓ Clear validation error messages
- ✓ Specific error codes (VALIDATION_ERROR, TIMEOUT, etc.)
- ✓ No generic "EmptyState" displays

### Requirement 2.5: CloudWatch Logs Verification
- ✓ Lambda environment variables set correctly (AWS_REGION, table names)
- ✓ Lambda timeout increased to 60 seconds
- ✓ No region mismatch errors in logs
- ✓ No environment variable warnings in logs
- ✓ Bedrock invocation success logged
- ✓ No AccessDeniedException or ResourceNotFoundException errors

## Test Output

The tests provide detailed console output:

```
✓ Translation completed in 3245ms
✓ 3 concurrent translations completed in 4567ms
✓ Retry count: 0 (max 3)
✓ Translation successful: "El clima es hermoso hoy"
✓ Cultural cards: 2
✓ Sensitivity alerts: 1
✓ Clear error message: "Text is required"
✓ AWS_REGION: eu-north-1
✓ Table name: LingoLocalStack-TranslationsTable
✓ Lambda timeout: 60s
✓ No region mismatch errors found in logs
✓ No environment variable warnings found in logs
✓ Found 5 Bedrock invocation log entries
✓ Bedrock invocations successful
✓ No Bedrock permission errors found in logs
```

## Troubleshooting

### Test Fails: "VITE_API_BASE_URL environment variable is required"

**Solution**: Set the `VITE_API_BASE_URL` environment variable to your API Gateway endpoint.

```bash
export VITE_API_BASE_URL=https://your-api-id.execute-api.eu-north-1.amazonaws.com
```

### Test Fails: "No log streams found"

**Solution**: The Lambda function may not have been invoked yet. Run a manual translation request first:

```bash
curl -X POST $VITE_API_BASE_URL/translations \
  -H "Content-Type: application/json" \
  -d '{"text":"Hello","sourceLanguage":"en","targetLanguage":"es"}'
```

### Test Fails: "AccessDeniedException"

**Solution**: Ensure your AWS credentials have the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "lambda:GetFunctionConfiguration",
        "logs:DescribeLogStreams",
        "logs:FilterLogEvents"
      ],
      "Resource": "*"
    }
  ]
}
```

### Test Fails: "Translation timeout"

**Solution**: Check the following:
1. Lambda timeout is set to 60 seconds (not 30)
2. Bedrock model is accessible in eu-north-1 region
3. No network issues between Lambda and Bedrock

### Test Fails: "Region mismatch errors found"

**Solution**: Verify all AWS services use the same region:
1. Check `AWS_REGION` environment variable in Lambda
2. Verify DynamoDB table is in eu-north-1
3. Verify Bedrock client uses eu-north-1

## Manual Verification

If automated tests fail, you can manually verify the deployment:

### 1. Check Lambda Configuration

```bash
aws lambda get-function-configuration \
  --function-name LingoLocalStack-TranslateFunction \
  --region eu-north-1
```

Verify:
- `Timeout: 60`
- `Environment.Variables.AWS_REGION: "eu-north-1"`
- `Environment.Variables.TRANSLATIONS_TABLE` is set

### 2. Check CloudWatch Logs

```bash
aws logs tail /aws/lambda/LingoLocalStack-TranslateFunction \
  --follow \
  --region eu-north-1
```

Look for:
- "Translation completed" messages
- No "AccessDeniedException" errors
- No "region mismatch" warnings

### 3. Test Translation Request

```bash
curl -X POST $VITE_API_BASE_URL/translations \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello, how are you?",
    "sourceLanguage": "en",
    "targetLanguage": "es",
    "userId": "test-user"
  }'
```

Expected response (within 5-10 seconds):
```json
{
  "translation": {
    "id": "...",
    "originalText": "Hello, how are you?",
    "translatedText": "Hola, ¿cómo estás?",
    "sourceLanguage": "en",
    "targetLanguage": "es",
    "timestamp": 1234567890,
    "confidence": 0.95
  },
  "culturalCards": [...],
  "sensitivityAlerts": [...]
}
```

## CI/CD Integration

To run integration tests in CI/CD pipelines:

```yaml
# .github/workflows/integration-tests.yml
name: Integration Tests

on:
  push:
    branches: [main]
  schedule:
    - cron: '0 */6 * * *' # Every 6 hours

jobs:
  integration-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          npm ci
          cd lambda/translate && npm ci && cd ../..
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: eu-north-1
      
      - name: Run integration tests
        env:
          VITE_API_BASE_URL: ${{ secrets.API_BASE_URL }}
          LAMBDA_FUNCTION_NAME: LingoLocalStack-TranslateFunction
        run: npm run test:integration
```

## Next Steps

After all integration tests pass:

1. ✓ Mark task 6 as complete in tasks.md
2. ✓ Proceed to task 7: Final checkpoint
3. ✓ Document any issues or observations
4. ✓ Update deployment documentation if needed
