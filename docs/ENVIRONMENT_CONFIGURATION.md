# Environment Configuration Guide

This document provides comprehensive information about environment variables used in the LingoLocal application.

## Table of Contents

- [Frontend Environment Variables](#frontend-environment-variables)
- [Backend Environment Variables](#backend-environment-variables)
- [AWS SDK v3 Configuration](#aws-sdk-v3-configuration)
- [Setup Instructions](#setup-instructions)
- [Troubleshooting](#troubleshooting)

## Frontend Environment Variables

The frontend uses Vite, which requires environment variables to be prefixed with `VITE_` to be exposed to the client-side code.

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | API Gateway endpoint URL | `https://abc123.execute-api.us-east-1.amazonaws.com` |

### Optional Variables

#### Cognito Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool ID | - |
| `VITE_COGNITO_CLIENT_ID` | Cognito App Client ID | - |
| `VITE_COGNITO_REGION` | AWS Region for Cognito | `us-east-1` |

#### Feature Flags

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_ENABLE_OFFLINE_MODE` | Enable offline mode features | `true` |
| `VITE_ENABLE_PWA` | Enable PWA features | `true` |
| `VITE_ENABLE_SPEECH_INPUT` | Enable speech input features | `true` |

#### Development Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_DEBUG_MODE` | Enable debug logging | `false` |
| `VITE_MOCK_API` | Mock API responses for development | `false` |

### Frontend Configuration Usage

The frontend uses a type-safe configuration utility:

```typescript
import { config } from '@/lib/config';

// Access configuration values
const apiUrl = config.apiBaseUrl;
const isOfflineEnabled = config.features.offlineMode;
```

## Backend Environment Variables

Backend Lambda functions receive environment variables from the CDK infrastructure stack.

### AWS Configuration

| Variable | Description | Set By |
|----------|-------------|--------|
| `AWS_REGION` | AWS Region for services | Lambda Runtime |
| `AWS_LAMBDA_FUNCTION_NAME` | Lambda function name | Lambda Runtime |
| `AWS_LAMBDA_FUNCTION_VERSION` | Lambda function version | Lambda Runtime |

### DynamoDB Table Names

These are automatically set by the CDK stack:

| Variable | Description | Used By |
|----------|-------------|---------|
| `TRANSLATIONS_TABLE` | Translations table name | Translation, History Lambdas |
| `CULTURAL_LEXICON_TABLE` | Cultural Lexicon table name | Translation, Cultural Analysis Lambdas |
| `USERS_TABLE` | Users table name | (Future use) |
| `FEEDBACK_TABLE` | Feedback table name | Feedback Lambda |
| `ACKNOWLEDGMENTS_TABLE` | Acknowledgments table name | Acknowledgment Lambda |

### Backend Configuration Usage

Lambda functions use the environment configuration utility:

```typescript
import { getTableName, getAwsRegion } from '../shared/env';

// Get table name with validation
const tableName = getTableName('TRANSLATIONS_TABLE');

// Get AWS region
const region = getAwsRegion();
```

## AWS SDK v3 Configuration

The application uses AWS SDK v3 with modular imports for optimal bundle size and performance.

### Modular Imports

Instead of importing the entire AWS SDK, we import only the specific clients and commands needed:

```typescript
// ✅ Good: Modular imports (AWS SDK v3)
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

// ❌ Bad: Importing entire SDK (AWS SDK v2 style)
import AWS from 'aws-sdk';
```

### Configured Services

#### DynamoDB Client

```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});
```

**Used Packages:**
- `@aws-sdk/client-dynamodb` - DynamoDB operations
- `@aws-sdk/util-dynamodb` - Marshall/unmarshall utilities

#### Bedrock Runtime Client

```typescript
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

const client = new BedrockRuntimeClient({
  region: 'us-east-1', // Bedrock is region-specific
});
```

**Used Packages:**
- `@aws-sdk/client-bedrock-runtime` - Bedrock model invocation

#### Cognito Client (Frontend)

```typescript
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';

const client = new CognitoIdentityProviderClient({
  region: config.cognito.region,
});
```

**Used Packages:**
- `@aws-sdk/client-cognito-identity-provider` - Cognito authentication

### Benefits of AWS SDK v3

1. **Smaller Bundle Size**: Only import what you need
2. **Better Performance**: Faster cold starts for Lambda functions
3. **Modern JavaScript**: Native Promise support, no callbacks
4. **TypeScript Support**: Built-in TypeScript definitions
5. **Modular Architecture**: Independent package versioning

## Setup Instructions

### 1. Frontend Setup

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Update `.env` with your values:
   ```bash
   # Get API endpoint from CDK deployment
   VITE_API_BASE_URL=https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com
   
   # Optional: Add Cognito configuration
   VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
   VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

3. Restart the development server:
   ```bash
   npm run dev
   ```

### 2. Backend Setup

Backend environment variables are automatically configured by the CDK stack. No manual setup required.

To verify Lambda environment variables:

```bash
# Check Lambda function configuration
aws lambda get-function-configuration \
  --function-name lingolocal-translation \
  --query 'Environment.Variables'
```

### 3. CDK Deployment

The CDK stack automatically sets environment variables for Lambda functions:

```typescript
// infrastructure/lib/lingolocal-stack.ts
const translationLambda = new lambda.Function(this, 'TranslationLambda', {
  // ...
  environment: {
    TRANSLATIONS_TABLE: this.translationsTable.tableName,
    CULTURAL_LEXICON_TABLE: this.culturalLexiconTable.tableName,
  },
});
```

## Troubleshooting

### Frontend Issues

#### "Missing required environment variable: VITE_API_BASE_URL"

**Solution**: Ensure `.env` file exists and contains `VITE_API_BASE_URL`.

```bash
# Check if .env file exists
ls -la .env

# Verify content
cat .env
```

#### Environment variables not updating

**Solution**: Restart the Vite development server. Vite only loads environment variables on startup.

```bash
# Stop the server (Ctrl+C) and restart
npm run dev
```

#### Environment variables undefined in browser

**Solution**: Ensure variables are prefixed with `VITE_`. Only `VITE_*` variables are exposed to the client.

```bash
# ✅ Correct
VITE_API_BASE_URL=https://...

# ❌ Wrong (not exposed to client)
API_BASE_URL=https://...
```

### Backend Issues

#### "Table name not configured: TRANSLATIONS_TABLE"

**Solution**: Ensure the CDK stack has been deployed and environment variables are set.

```bash
# Redeploy CDK stack
cd infrastructure
npm run deploy
```

#### "Missing required environment variable: AWS_REGION"

**Solution**: This should be automatically set by Lambda runtime. If missing, check Lambda configuration.

```bash
# Check Lambda environment variables
aws lambda get-function-configuration \
  --function-name lingolocal-translation
```

### AWS SDK v3 Issues

#### "Cannot find module '@aws-sdk/client-dynamodb'"

**Solution**: Install the required AWS SDK v3 packages.

```bash
# For Lambda functions
cd lambda/translate
npm install @aws-sdk/client-dynamodb @aws-sdk/util-dynamodb

# For frontend (if using Cognito)
npm install @aws-sdk/client-cognito-identity-provider
```

#### "Region is required"

**Solution**: Ensure AWS region is configured in the client initialization.

```typescript
// Add explicit region configuration
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
});
```

## Best Practices

### Frontend

1. **Never commit `.env` files**: Add `.env` to `.gitignore`
2. **Use `.env.example`**: Document all required variables
3. **Validate on startup**: Use the config utility to validate required variables
4. **Type safety**: Use TypeScript types for environment variables

### Backend

1. **Use environment utilities**: Import from `shared/env.ts`
2. **Validate table names**: Use `getTableName()` for validation
3. **Handle missing variables**: Throw descriptive errors
4. **Document in CDK**: Comment environment variables in stack definition

### AWS SDK v3

1. **Import only what you need**: Use modular imports
2. **Reuse clients**: Create client instances once and reuse
3. **Configure region explicitly**: Don't rely on defaults
4. **Handle errors**: Implement retry logic for transient failures

## Security Considerations

1. **Never expose secrets**: Don't put sensitive data in `VITE_*` variables
2. **Use AWS Secrets Manager**: For sensitive backend configuration
3. **Rotate credentials**: Regularly rotate API keys and tokens
4. **Limit permissions**: Use least-privilege IAM policies
5. **Encrypt at rest**: Enable DynamoDB encryption
6. **Use HTTPS**: Always use secure connections

## References

- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [AWS SDK v3 Documentation](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)
- [AWS Lambda Environment Variables](https://docs.aws.amazon.com/lambda/latest/dg/configuration-envvars.html)
- [AWS CDK Environment Variables](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_lambda.Function.html#environment)
