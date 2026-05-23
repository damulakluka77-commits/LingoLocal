# LingoLocal Deployment Guide

## Prerequisites

- AWS CLI installed and configured
- Node.js 18+ installed
- **No Docker required** (using manual build approach)

## Quick Deployment

### Option 1: Automated Script (Recommended)

```bash
chmod +x deploy.sh
./deploy.sh
```

This script will:
1. Build all Lambda functions
2. Build infrastructure
3. Deploy to AWS

### Option 2: Manual Steps

## Manual Deployment Steps

### 1. Build Lambda Functions

```bash
chmod +x build-lambdas.sh
./build-lambdas.sh
```

This compiles TypeScript to JavaScript for all Lambda functions.

### 2. Build Infrastructure

```bash
cd infrastructure
npm install
npm run build
```

### 3. Bootstrap CDK (First Time Only)

```bash
npx cdk bootstrap
```

### 4. Deploy to AWS

```bash
npx cdk deploy
```

The CDK will:
- Deploy DynamoDB tables
- Deploy Lambda functions with compiled code
- Deploy API Gateway
- Deploy Cognito User Pool

### 5. Test Deployment

After deployment, note the API endpoint from the CDK output, then run:

```bash
./test-deployment.sh <API_ENDPOINT>
```

Example:
```bash
./test-deployment.sh https://abc123.execute-api.eu-north-1.amazonaws.com
```

### 6. View Logs

```bash
# Check recent logs
./check-logs.sh

# Or follow live logs
aws logs tail /aws/lambda/lingolocal-translation --follow
aws logs tail /aws/lambda/lingolocal-history --follow
aws logs tail /aws/lambda/lingolocal-cultural-analysis --follow
```

## Troubleshooting

### Lambda Returns "Internal Server Error"

Check CloudWatch logs:
```bash
cd infrastructure
./check-logs.sh
```

### "Cannot find module 'index'" Error

Make sure you built the Lambda functions:
```bash
./build-lambdas.sh
```

### AWS Credentials Not Found

Configure AWS CLI:
```bash
aws configure
```

### TypeScript Compilation Errors

Check diagnostics in each Lambda directory:
```bash
cd lambda/translate && npm run build
cd lambda/history && npm run build
cd lambda/cultural-analysis && npm run build
```

## Cleanup

To remove all resources:

```bash
cd infrastructure
npx cdk destroy
```

## Notes

- All resources are configured for AWS Free Tier
- Lambda functions are built locally (no Docker required)
- DynamoDB tables have 90-day TTL configured
- API Gateway has CORS enabled for all origins
- JavaScript files are generated alongside TypeScript files

## File Structure After Build

```
lambda/
├── translate/
│   ├── index.ts          # TypeScript source
│   ├── index.js          # Compiled JavaScript (deployed)
│   ├── services/
│   │   ├── *.ts
│   │   └── *.js
│   └── node_modules/     # Dependencies (deployed)
├── history/
│   ├── index.ts
│   ├── index.js
│   └── node_modules/
└── cultural-analysis/
    ├── index.ts
    ├── index.js
    └── node_modules/
```
