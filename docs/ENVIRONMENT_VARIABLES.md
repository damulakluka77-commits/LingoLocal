# Environment Variables Configuration Guide

This guide explains all environment variables used in LingoLocal and how to configure them for different environments.

## Overview

LingoLocal uses environment variables for:
- API endpoint configuration
- AWS service integration
- Authentication settings
- Feature flags
- Development vs. production settings

## Frontend Environment Variables

Frontend variables are prefixed with `VITE_` and are embedded at build time.

### Required Variables

#### VITE_API_BASE_URL

**Description**: Base URL for the API Gateway endpoint

**Format**: `https://[api-id].execute-api.[region].amazonaws.com`

**Example**: 
```env
VITE_API_BASE_URL=https://abc123xyz.execute-api.us-east-1.amazonaws.com
```

**How to Get**:
```bash
# After CDK deployment
aws cloudformation describe-stacks \
  --stack-name LingoLocalStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text
```

**Required**: Yes

---

#### VITE_COGNITO_USER_POOL_ID

**Description**: AWS Cognito User Pool ID for authentication

**Format**: `[region]_[alphanumeric]`

**Example**:
```env
VITE_COGNITO_USER_POOL_ID=us-east-1_ABC123XYZ
```

**How to Get**:
```bash
aws cloudformation describe-stacks \
  --stack-name LingoLocalStack \
  --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
  --output text
```

**Required**: Yes (for authentication features)

---

#### VITE_COGNITO_CLIENT_ID

**Description**: Cognito User Pool Client ID

**Format**: Alphanumeric string

**Example**:
```env
VITE_COGNITO_CLIENT_ID=1a2b3c4d5e6f7g8h9i0j
```

**How to Get**:
```bash
# First get User Pool ID, then:
aws cognito-idp list-user-pool-clients \
  --user-pool-id us-east-1_ABC123XYZ \
  --query 'UserPoolClients[0].ClientId' \
  --output text
```

**Required**: Yes (for authentication features)

---

#### VITE_COGNITO_REGION

**Description**: AWS region where Cognito User Pool is deployed

**Format**: AWS region code

**Example**:
```env
VITE_COGNITO_REGION=us-east-1
```

**Default**: `us-east-1`

**Required**: Yes

---

### Optional Variables

#### VITE_ENABLE_OFFLINE_MODE

**Description**: Enable offline-first capabilities

**Format**: `true` or `false`

**Example**:
```env
VITE_ENABLE_OFFLINE_MODE=true
```

**Default**: `true`

**Required**: No

---

#### VITE_CACHE_SIZE_LIMIT

**Description**: Maximum number of translations to cache offline

**Format**: Integer

**Example**:
```env
VITE_CACHE_SIZE_LIMIT=100
```

**Default**: `100`

**Required**: No

---

#### VITE_ENABLE_ANALYTICS

**Description**: Enable usage analytics

**Format**: `true` or `false`

**Example**:
```env
VITE_ENABLE_ANALYTICS=false
```

**Default**: `false`

**Required**: No

---

## Backend Environment Variables (Lambda)

Backend variables are configured in the CDK stack and passed to Lambda functions.

### Translation Lambda

#### TRANSLATIONS_TABLE

**Description**: DynamoDB table name for storing translations

**Set By**: CDK deployment (automatic)

**Example**: `lingolocal-translations`

---

#### CULTURAL_LEXICON_TABLE

**Description**: DynamoDB table name for cultural context data

**Set By**: CDK deployment (automatic)

**Example**: `lingolocal-cultural-lexicon`

---

#### AWS_REGION

**Description**: AWS region for service calls

**Set By**: Lambda runtime (automatic)

**Example**: `us-east-1`

---

### History Lambda

#### TRANSLATIONS_TABLE

**Description**: DynamoDB table name for querying translation history

**Set By**: CDK deployment (automatic)

**Example**: `lingolocal-translations`

---

### Feedback Lambda

#### FEEDBACK_TABLE

**Description**: DynamoDB table name for storing user feedback

**Set By**: CDK deployment (automatic)

**Example**: `lingolocal-feedback`

---

### Cleanup Lambda

#### TRANSLATIONS_TABLE_NAME

**Description**: DynamoDB table name for cleanup operations

**Set By**: CDK deployment (automatic)

**Example**: `lingolocal-translations`

---

## Configuration by Environment

### Development Environment

Create `.env.development`:

```env
# API Configuration
VITE_API_BASE_URL=https://dev-api.execute-api.us-east-1.amazonaws.com

# Cognito Configuration
VITE_COGNITO_USER_POOL_ID=us-east-1_DEVPOOL
VITE_COGNITO_CLIENT_ID=dev-client-id
VITE_COGNITO_REGION=us-east-1

# Development Features
VITE_ENABLE_OFFLINE_MODE=true
VITE_CACHE_SIZE_LIMIT=50
VITE_ENABLE_ANALYTICS=false
```

### Staging Environment

Create `.env.staging`:

```env
# API Configuration
VITE_API_BASE_URL=https://staging-api.execute-api.us-east-1.amazonaws.com

# Cognito Configuration
VITE_COGNITO_USER_POOL_ID=us-east-1_STAGINGPOOL
VITE_COGNITO_CLIENT_ID=staging-client-id
VITE_COGNITO_REGION=us-east-1

# Staging Features
VITE_ENABLE_OFFLINE_MODE=true
VITE_CACHE_SIZE_LIMIT=100
VITE_ENABLE_ANALYTICS=true
```

### Production Environment

Create `.env.production`:

```env
# API Configuration
VITE_API_BASE_URL=https://api.lingolocal.com

# Cognito Configuration
VITE_COGNITO_USER_POOL_ID=us-east-1_PRODPOOL
VITE_COGNITO_CLIENT_ID=prod-client-id
VITE_COGNITO_REGION=us-east-1

# Production Features
VITE_ENABLE_OFFLINE_MODE=true
VITE_CACHE_SIZE_LIMIT=100
VITE_ENABLE_ANALYTICS=true
```

## Setup Instructions

### Initial Setup

1. **Copy the example file**:
   ```bash
   cp .env.example .env
   ```

2. **Deploy infrastructure** (if not already done):
   ```bash
   cd infrastructure
   npx cdk deploy
   ```

3. **Get API endpoint**:
   ```bash
   aws cloudformation describe-stacks \
     --stack-name LingoLocalStack \
     --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
     --output text
   ```

4. **Get Cognito User Pool ID**:
   ```bash
   aws cloudformation describe-stacks \
     --stack-name LingoLocalStack \
     --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
     --output text
   ```

5. **Get Cognito Client ID**:
   ```bash
   USER_POOL_ID=$(aws cloudformation describe-stacks \
     --stack-name LingoLocalStack \
     --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
     --output text)
   
   aws cognito-idp list-user-pool-clients \
     --user-pool-id $USER_POOL_ID \
     --query 'UserPoolClients[0].ClientId' \
     --output text
   ```

6. **Update .env file** with the values from steps 3-5

7. **Verify configuration**:
   ```bash
   cat .env
   ```

### Automated Setup Script

Create `setup-env.sh`:

```bash
#!/bin/bash
set -e

echo "Setting up environment variables..."

# Get stack outputs
STACK_NAME="LingoLocalStack"

echo "Fetching API endpoint..."
API_ENDPOINT=$(aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text)

echo "Fetching User Pool ID..."
USER_POOL_ID=$(aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
  --output text)

echo "Fetching Client ID..."
CLIENT_ID=$(aws cognito-idp list-user-pool-clients \
  --user-pool-id $USER_POOL_ID \
  --query 'UserPoolClients[0].ClientId' \
  --output text)

REGION=$(aws configure get region)

# Create .env file
cat > .env << EOF
# API Configuration
VITE_API_BASE_URL=$API_ENDPOINT

# Cognito Configuration
VITE_COGNITO_USER_POOL_ID=$USER_POOL_ID
VITE_COGNITO_CLIENT_ID=$CLIENT_ID
VITE_COGNITO_REGION=$REGION

# Optional Features
VITE_ENABLE_OFFLINE_MODE=true
VITE_CACHE_SIZE_LIMIT=100
VITE_ENABLE_ANALYTICS=false
EOF

echo "✓ Environment variables configured successfully!"
echo ""
echo "Configuration:"
echo "  API Endpoint: $API_ENDPOINT"
echo "  User Pool ID: $USER_POOL_ID"
echo "  Client ID: $CLIENT_ID"
echo "  Region: $REGION"
```

Usage:
```bash
chmod +x setup-env.sh
./setup-env.sh
```

## Validation

### Validate Frontend Configuration

```bash
# Check if .env file exists
test -f .env && echo "✓ .env file exists" || echo "✗ .env file missing"

# Check required variables
grep -q "VITE_API_BASE_URL" .env && echo "✓ API URL configured" || echo "✗ API URL missing"
grep -q "VITE_COGNITO_USER_POOL_ID" .env && echo "✓ User Pool ID configured" || echo "✗ User Pool ID missing"
grep -q "VITE_COGNITO_CLIENT_ID" .env && echo "✓ Client ID configured" || echo "✗ Client ID missing"
```

### Test API Connectivity

```bash
# Load environment variables
source .env

# Test API endpoint
curl -X POST "$VITE_API_BASE_URL/translations" \
  -H "Content-Type: application/json" \
  -d '{"text":"test","sourceLanguage":"en","targetLanguage":"es"}' \
  -w "\nHTTP Status: %{http_code}\n"
```

Expected: HTTP Status 200 with translation response

### Test Cognito Configuration

```bash
# Verify User Pool exists
aws cognito-idp describe-user-pool \
  --user-pool-id $VITE_COGNITO_USER_POOL_ID

# Verify Client exists
aws cognito-idp describe-user-pool-client \
  --user-pool-id $VITE_COGNITO_USER_POOL_ID \
  --client-id $VITE_COGNITO_CLIENT_ID
```

## Troubleshooting

### Issue: API endpoint returns 403 Forbidden

**Cause**: CORS configuration or invalid API endpoint

**Solution**:
1. Verify API endpoint is correct
2. Check API Gateway CORS settings
3. Ensure request includes proper headers

### Issue: Cognito authentication fails

**Cause**: Invalid User Pool ID or Client ID

**Solution**:
```bash
# Verify User Pool ID
aws cognito-idp describe-user-pool --user-pool-id YOUR_POOL_ID

# Verify Client ID
aws cognito-idp describe-user-pool-client \
  --user-pool-id YOUR_POOL_ID \
  --client-id YOUR_CLIENT_ID
```

### Issue: Environment variables not loading

**Cause**: Vite requires rebuild after .env changes

**Solution**:
```bash
# Restart dev server
npm run dev

# Or rebuild for production
npm run build
```

### Issue: Variables undefined in browser

**Cause**: Variables must be prefixed with `VITE_`

**Solution**:
- Rename variables to include `VITE_` prefix
- Rebuild application
- Clear browser cache

## Security Best Practices

1. **Never commit .env files**:
   ```bash
   # Verify .env is in .gitignore
   grep -q "^\.env$" .gitignore && echo "✓ .env ignored" || echo "✗ Add .env to .gitignore"
   ```

2. **Use different credentials per environment**:
   - Development: `.env.development`
   - Staging: `.env.staging`
   - Production: `.env.production`

3. **Rotate credentials regularly**:
   - Update Cognito Client secrets
   - Regenerate API keys
   - Update environment files

4. **Use AWS Secrets Manager for sensitive data** (production):
   ```bash
   # Store secret
   aws secretsmanager create-secret \
     --name lingolocal/api-key \
     --secret-string "your-secret-value"
   
   # Retrieve in Lambda
   # (handled automatically by CDK)
   ```

5. **Limit variable exposure**:
   - Only include necessary variables
   - Use environment-specific files
   - Avoid logging sensitive values

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Deploy Frontend

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Create .env file
        run: |
          cat > .env << EOF
          VITE_API_BASE_URL=${{ secrets.API_BASE_URL }}
          VITE_COGNITO_USER_POOL_ID=${{ secrets.COGNITO_USER_POOL_ID }}
          VITE_COGNITO_CLIENT_ID=${{ secrets.COGNITO_CLIENT_ID }}
          VITE_COGNITO_REGION=${{ secrets.AWS_REGION }}
          EOF
      
      - name: Build
        run: |
          npm ci
          npm run build
      
      - name: Deploy to S3
        run: |
          aws s3 sync dist/ s3://${{ secrets.S3_BUCKET }}/ --delete
```

Store secrets in GitHub repository settings.

## Reference

### All Variables Summary

| Variable | Type | Required | Default | Description |
|----------|------|----------|---------|-------------|
| `VITE_API_BASE_URL` | Frontend | Yes | - | API Gateway endpoint |
| `VITE_COGNITO_USER_POOL_ID` | Frontend | Yes | - | Cognito User Pool ID |
| `VITE_COGNITO_CLIENT_ID` | Frontend | Yes | - | Cognito Client ID |
| `VITE_COGNITO_REGION` | Frontend | Yes | `us-east-1` | AWS region |
| `VITE_ENABLE_OFFLINE_MODE` | Frontend | No | `true` | Offline capabilities |
| `VITE_CACHE_SIZE_LIMIT` | Frontend | No | `100` | Max cached translations |
| `VITE_ENABLE_ANALYTICS` | Frontend | No | `false` | Usage analytics |
| `TRANSLATIONS_TABLE` | Backend | Auto | - | Translations table name |
| `CULTURAL_LEXICON_TABLE` | Backend | Auto | - | Lexicon table name |
| `FEEDBACK_TABLE` | Backend | Auto | - | Feedback table name |
| `AWS_REGION` | Backend | Auto | - | AWS region |

## Next Steps

- [CDK Deployment Guide](./CDK_DEPLOYMENT_GUIDE.md)
- [API Endpoints Documentation](./API_ENDPOINTS.md)
- [User Guide](./USER_GUIDE.md)
