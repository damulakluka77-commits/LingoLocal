# CDK Deployment Guide

This guide provides step-by-step instructions for deploying the LingoLocal infrastructure using AWS CDK.

## Prerequisites

Before deploying, ensure you have:

- **AWS Account** with appropriate permissions
- **AWS CLI** installed and configured (`aws configure`)
- **Node.js 18.x or later** installed
- **AWS CDK CLI** installed globally: `npm install -g aws-cdk`
- **Git** for cloning the repository

## Architecture Overview

LingoLocal uses a serverless architecture with the following AWS services:

- **DynamoDB**: 4 tables (translations, cultural lexicon, users, feedback)
- **Lambda**: 5 functions (translation, cultural analysis, history, feedback, cleanup)
- **API Gateway**: HTTP API for REST endpoints
- **Cognito**: User authentication and authorization
- **S3**: Static website hosting
- **CloudFront**: CDN with HTTPS for frontend delivery
- **EventBridge**: Scheduled cleanup tasks

## Step 1: Clone and Setup

```bash
# Clone the repository
git clone <repository-url>
cd LingoLocal

# Install root dependencies
npm install

# Install infrastructure dependencies
cd infrastructure
npm install
cd ..
```

## Step 2: Build Lambda Functions

Lambda functions must be compiled from TypeScript to JavaScript before deployment.

### Build Lambda Layer (Shared Utilities)

```bash
cd lambda/layers/shared-utils
chmod +x build.sh
./build.sh
cd ../../..
```

This creates the shared logger utility that optimizes cold start performance.

### Build All Lambda Functions

```bash
# Use the automated build script
chmod +x build-lambdas.sh
./build-lambdas.sh
```

Or build individually:

```bash
# Translation Lambda
cd lambda/translate
npm install
npm run build

# Cultural Analysis Lambda
cd ../cultural-analysis
npm install
npm run build

# History Lambda
cd ../history
npm install
npm run build

# Feedback Lambda
cd ../feedback
npm install
npm run build

# Cleanup Lambda
cd ../cleanup
npm install
npm run build

cd ../..
```

## Step 3: Configure AWS Credentials

Ensure your AWS credentials are configured:

```bash
aws configure
```

You'll need:
- AWS Access Key ID
- AWS Secret Access Key
- Default region (e.g., `us-east-1`)
- Output format (e.g., `json`)

Verify your credentials:

```bash
aws sts get-caller-identity
```

## Step 4: Bootstrap CDK (First Time Only)

If this is your first CDK deployment in this AWS account/region:

```bash
cd infrastructure
npx cdk bootstrap
```

This creates the necessary S3 bucket and IAM roles for CDK deployments.

## Step 5: Review Infrastructure Changes

Preview what will be deployed:

```bash
npx cdk synth
```

This generates the CloudFormation template. Review the output to understand what resources will be created.

To see a diff of changes:

```bash
npx cdk diff
```

## Step 6: Deploy Infrastructure

Deploy all resources:

```bash
npx cdk deploy
```

You'll see a summary of changes. Type `y` to confirm deployment.

**Deployment time**: Approximately 5-10 minutes.

### What Gets Deployed

1. **DynamoDB Tables**:
   - `lingolocal-translations` (with GSI for language pairs)
   - `lingolocal-cultural-lexicon` (with GSI for categories)
   - `lingolocal-users`
   - `lingolocal-feedback` (with GSI for feedback types)

2. **Lambda Functions**:
   - `lingolocal-translation` (with provisioned concurrency)
   - `lingolocal-cultural-analysis` (with provisioned concurrency)
   - `lingolocal-history`
   - `lingolocal-feedback`
   - `lingolocal-cleanup`

3. **Lambda Layer**:
   - `lingolocal-shared-utils` (cold start optimization)

4. **API Gateway**:
   - HTTP API with CORS enabled
   - Routes: `/translations`, `/history`, `/feedback`

5. **Cognito User Pool**:
   - Email-based authentication
   - Password policy enforcement

6. **S3 Bucket**:
   - Website hosting bucket (private)

7. **CloudFront Distribution**:
   - HTTPS-only access
   - Caching optimized for PWA

8. **EventBridge Rule**:
   - Daily cleanup schedule (2 AM UTC)

## Step 7: Capture Deployment Outputs

After deployment completes, CDK will display important outputs:

```
Outputs:
LingoLocalStack.ApiEndpoint = https://abc123.execute-api.us-east-1.amazonaws.com
LingoLocalStack.CloudFrontDomainName = d1234567890.cloudfront.net
LingoLocalStack.UserPoolId = us-east-1_ABC123
LingoLocalStack.TranslationsTableName = lingolocal-translations
...
```

**Save these values** - you'll need them for frontend configuration.

To retrieve outputs later:

```bash
aws cloudformation describe-stacks \
  --stack-name LingoLocalStack \
  --query 'Stacks[0].Outputs'
```

## Step 8: Configure Frontend Environment

Create a `.env` file in the project root:

```bash
cd ..
cp .env.example .env
```

Edit `.env` with your deployment outputs:

```env
# API Configuration
VITE_API_BASE_URL=https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com

# Cognito Configuration
VITE_COGNITO_USER_POOL_ID=us-east-1_ABC123
VITE_COGNITO_CLIENT_ID=your-client-id
VITE_COGNITO_REGION=us-east-1
```

To get the Cognito Client ID:

```bash
aws cognito-idp list-user-pool-clients \
  --user-pool-id us-east-1_ABC123 \
  --query 'UserPoolClients[0].ClientId' \
  --output text
```

## Step 9: Build and Deploy Frontend

Build the frontend application:

```bash
npm run build
```

Deploy to S3:

```bash
aws s3 sync dist/ s3://lingolocal-website-YOUR-ACCOUNT-ID/ --delete
```

Invalidate CloudFront cache:

```bash
aws cloudfront create-invalidation \
  --distribution-id YOUR-DISTRIBUTION-ID \
  --paths "/*"
```

## Step 10: Verify Deployment

### Test API Endpoints

```bash
# Test translation endpoint
curl -X POST "https://your-api-endpoint.amazonaws.com/translations" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello world",
    "sourceLanguage": "en",
    "targetLanguage": "es"
  }'
```

Expected response:
```json
{
  "translation": {
    "id": "...",
    "originalText": "Hello world",
    "translatedText": "Hola mundo",
    ...
  },
  "culturalCards": [],
  "sensitivityAlerts": []
}
```

### Test Frontend

Open your CloudFront domain in a browser:
```
https://d1234567890.cloudfront.net
```

The application should load and be accessible via HTTPS.

## Updating the Deployment

### Update Lambda Code Only

For quick updates to Lambda code without infrastructure changes:

```bash
# Rebuild Lambda functions
./build-lambdas.sh

# Deploy with hotswap (faster)
cd infrastructure
npx cdk deploy --hotswap
```

### Update Infrastructure

For infrastructure changes:

```bash
cd infrastructure
npx cdk deploy
```

### Update Frontend Only

```bash
npm run build
aws s3 sync dist/ s3://lingolocal-website-YOUR-ACCOUNT-ID/ --delete
aws cloudfront create-invalidation --distribution-id YOUR-DISTRIBUTION-ID --paths "/*"
```

## Monitoring and Logs

### View Lambda Logs

```bash
# Translation Lambda
aws logs tail /aws/lambda/lingolocal-translation --follow

# Cultural Analysis Lambda
aws logs tail /aws/lambda/lingolocal-cultural-analysis --follow

# History Lambda
aws logs tail /aws/lambda/lingolocal-history --follow
```

### Check DynamoDB Tables

```bash
# List tables
aws dynamodb list-tables

# Scan translations table (limit 10)
aws dynamodb scan \
  --table-name lingolocal-translations \
  --max-items 10
```

### Monitor API Gateway

```bash
# Get API details
aws apigatewayv2 get-apis

# View recent requests (CloudWatch Logs)
aws logs tail /aws/apigateway/lingolocal-api --follow
```

## Troubleshooting

### Issue: CDK Bootstrap Failed

**Error**: `Unable to resolve AWS account to use`

**Solution**:
```bash
# Verify AWS credentials
aws sts get-caller-identity

# Reconfigure if needed
aws configure
```

### Issue: Lambda Build Errors

**Error**: `Cannot find module 'index'`

**Solution**:
```bash
# Rebuild Lambda functions
./build-lambdas.sh

# Verify .js files exist
ls lambda/translate/*.js
```

### Issue: Deployment Timeout

**Error**: `Stack creation timed out`

**Solution**:
- Check CloudFormation console for specific resource failures
- Verify IAM permissions
- Check service quotas (Lambda, DynamoDB)

### Issue: API Returns 500 Error

**Solution**:
```bash
# Check Lambda logs
cd infrastructure
./check-logs.sh

# Common causes:
# - Missing environment variables
# - DynamoDB permissions
# - Bedrock permissions
```

### Issue: Frontend Not Loading

**Solution**:
1. Verify CloudFront distribution is deployed
2. Check S3 bucket has files: `aws s3 ls s3://lingolocal-website-YOUR-ACCOUNT-ID/`
3. Verify `.env` file has correct API endpoint
4. Check browser console for errors

## Cost Optimization

### Free Tier Resources

LingoLocal is designed to stay within AWS Free Tier:

- **Lambda**: 1M requests/month, 400,000 GB-seconds compute
- **DynamoDB**: 25 GB storage, 25 read/write capacity units
- **API Gateway**: 1M requests/month (first 12 months)
- **CloudFront**: 50 GB data transfer out (first 12 months)

### Reduce Costs

1. **Disable Provisioned Concurrency** (saves ~$10/month per function):
   ```typescript
   // In infrastructure/lib/lingolocal-stack.ts
   // Comment out or set to 0:
   provisionedConcurrentExecutions: 0
   ```

2. **Reduce Lambda Memory**:
   ```typescript
   memorySize: 256, // Instead of 512
   ```

3. **Shorten Log Retention**:
   ```bash
   aws logs put-retention-policy \
     --log-group-name /aws/lambda/lingolocal-translation \
     --retention-in-days 7
   ```

## Cleanup and Removal

To delete all resources:

```bash
cd infrastructure
npx cdk destroy
```

This removes:
- All Lambda functions
- DynamoDB tables (data will be lost)
- API Gateway
- Cognito User Pool
- S3 bucket and CloudFront distribution

**Warning**: This action is irreversible. Backup any important data first.

## Production Considerations

Before deploying to production:

1. **Change Removal Policy**:
   ```typescript
   removalPolicy: cdk.RemovalPolicy.RETAIN, // Instead of DESTROY
   ```

2. **Enable Point-in-Time Recovery** for DynamoDB:
   ```typescript
   pointInTimeRecovery: true,
   ```

3. **Add Custom Domain**:
   - Register domain in Route 53
   - Create ACM certificate
   - Configure CloudFront with custom domain

4. **Enable CloudWatch Alarms**:
   - Lambda errors
   - API Gateway 5xx errors
   - DynamoDB throttling

5. **Implement Backup Strategy**:
   - Enable DynamoDB backups
   - Configure S3 versioning

6. **Review IAM Permissions**:
   - Apply principle of least privilege
   - Remove wildcard permissions

## Next Steps

- [Environment Variables Configuration](./ENVIRONMENT_VARIABLES.md)
- [API Endpoints Documentation](./API_ENDPOINTS.md)
- [User Guide for Humanitarian Workers](./USER_GUIDE.md)

## Support

For deployment issues:
- Check CloudFormation events in AWS Console
- Review Lambda logs in CloudWatch
- Verify IAM permissions
- Check AWS service quotas
