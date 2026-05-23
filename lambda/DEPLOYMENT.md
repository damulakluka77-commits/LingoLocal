# Lambda Deployment Guide

This guide covers deploying the optimized Lambda functions with cold start improvements.

## Prerequisites

- Node.js 18.x or later
- AWS CLI configured with appropriate credentials
- AWS CDK CLI installed (`npm install -g aws-cdk`)
- TypeScript compiler (`npm install -g typescript`)

## Pre-Deployment Steps

### 1. Build Lambda Layer

The shared utilities layer must be built before deployment:

```bash
cd lambda/layers/shared-utils
chmod +x build.sh
./build.sh
cd ../../..
```

This compiles the TypeScript logger to JavaScript in the layer structure.

### 2. Build Lambda Functions

Build each Lambda function:

```bash
# Translation Lambda
cd lambda/translate
npm install
npm run build
cd ../..

# Cultural Analysis Lambda
cd lambda/cultural-analysis
npm install
npm run build
cd ../..

# History Lambda
cd lambda/history
npm install
npm run build
cd ../..

# Cleanup Lambda
cd lambda/cleanup
npm install
npm run build
cd ../..
```

Or use the convenience script:

```bash
# Create build-all.sh
cat > lambda/build-all.sh << 'EOF'
#!/bin/bash
set -e

echo "Building all Lambda functions..."

# Build layer
echo "Building shared layer..."
cd layers/shared-utils
./build.sh
cd ../..

# Build functions
for dir in translate cultural-analysis history cleanup; do
  echo "Building $dir..."
  cd $dir
  npm install
  npm run build
  cd ..
done

echo "All Lambda functions built successfully!"
EOF

chmod +x lambda/build-all.sh
./lambda/build-all.sh
```

## Deployment with CDK

### 1. Install CDK Dependencies

```bash
cd infrastructure
npm install
```

### 2. Bootstrap CDK (First Time Only)

If this is your first CDK deployment in this AWS account/region:

```bash
cdk bootstrap aws://ACCOUNT-ID/REGION
```

### 3. Synthesize CloudFormation Template

Preview the changes:

```bash
cdk synth
```

### 4. Deploy Stack

Deploy all resources:

```bash
cdk deploy
```

Review the changes and confirm when prompted.

### 5. Verify Deployment

Check the outputs:

```bash
cdk deploy --outputs-file outputs.json
cat outputs.json
```

Expected outputs:
- `TranslationsTableName`
- `CulturalLexiconTableName`
- `ApiEndpoint`
- `SharedUtilsLayerArn`
- `TranslationLambdaAliasArn`
- `CulturalAnalysisLambdaAliasArn`

## Post-Deployment Verification

### 1. Check Lambda Functions

```bash
# List functions
aws lambda list-functions --query 'Functions[?starts_with(FunctionName, `lingolocal`)].FunctionName'

# Check layer attachment
aws lambda get-function --function-name lingolocal-translation \
  --query 'Configuration.Layers[*].Arn'

# Check provisioned concurrency
aws lambda get-provisioned-concurrency-config \
  --function-name lingolocal-translation \
  --qualifier live
```

### 2. Test Translation Endpoint

```bash
# Get API endpoint from outputs
API_ENDPOINT=$(aws cloudformation describe-stacks \
  --stack-name LingoLocalStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text)

# Test translation
curl -X POST "${API_ENDPOINT}/translations" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello world",
    "sourceLanguage": "en",
    "targetLanguage": "es"
  }'
```

### 3. Monitor Cold Starts

```bash
# Check CloudWatch Logs for cold starts
aws logs filter-log-events \
  --log-group-name /aws/lambda/lingolocal-translation \
  --filter-pattern "Lambda cold start detected" \
  --start-time $(date -u -d '1 hour ago' +%s)000

# Check provisioned concurrency metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name ProvisionedConcurrentExecutions \
  --dimensions Name=FunctionName,Value=lingolocal-translation \
  --start-time $(date -u -d '1 hour ago' --iso-8601) \
  --end-time $(date -u --iso-8601) \
  --period 300 \
  --statistics Average
```

## Updating Lambda Functions

### Update Function Code Only

If you only changed function code (not infrastructure):

```bash
# Build the function
cd lambda/translate
npm run build

# Update function code directly
cd ../../infrastructure
cdk deploy --hotswap
```

The `--hotswap` flag updates Lambda code without full CloudFormation deployment (faster for development).

### Update Layer

If you changed the shared logger:

```bash
# Rebuild layer
cd lambda/layers/shared-utils
./build.sh

# Deploy with CDK
cd ../../../infrastructure
cdk deploy
```

This creates a new layer version and updates all functions to use it.

### Update Provisioned Concurrency

To change provisioned concurrency settings:

1. Edit `infrastructure/lib/lingolocal-stack.ts`
2. Change `provisionedConcurrentExecutions` value
3. Deploy:

```bash
cd infrastructure
cdk deploy
```

## Rollback

### Rollback to Previous Version

```bash
# List stack events
aws cloudformation describe-stack-events \
  --stack-name LingoLocalStack \
  --max-items 20

# Rollback
aws cloudformation rollback-stack --stack-name LingoLocalStack
```

### Rollback Lambda Function Only

```bash
# List versions
aws lambda list-versions-by-function \
  --function-name lingolocal-translation

# Update alias to previous version
aws lambda update-alias \
  --function-name lingolocal-translation \
  --name live \
  --function-version 2
```

## Troubleshooting

### Issue: Layer not found during deployment

**Error**: `Cannot find module '/opt/nodejs/logger'`

**Solution**:
```bash
# Rebuild layer
cd lambda/layers/shared-utils
./build.sh

# Verify nodejs/logger.js exists
ls -la nodejs/

# Redeploy
cd ../../../infrastructure
cdk deploy
```

### Issue: Provisioned concurrency not working

**Symptoms**: Still seeing cold starts

**Solution**:
```bash
# Check alias configuration
aws lambda get-alias \
  --function-name lingolocal-translation \
  --name live

# Check provisioned concurrency status
aws lambda get-provisioned-concurrency-config \
  --function-name lingolocal-translation \
  --qualifier live

# Status should be "READY"
# If "IN_PROGRESS", wait a few minutes
```

### Issue: High deployment costs

**Cause**: Provisioned concurrency incurs charges

**Solution**:
```bash
# Reduce provisioned concurrency
# Edit infrastructure/lib/lingolocal-stack.ts
# Change provisionedConcurrentExecutions to 1 or 0

# Or delete provisioned concurrency
aws lambda delete-provisioned-concurrency-config \
  --function-name lingolocal-translation \
  --qualifier live
```

### Issue: CDK deployment fails

**Common causes**:
1. Missing permissions
2. Resource limits exceeded
3. Invalid configuration

**Solution**:
```bash
# Check CDK diff
cdk diff

# Check CloudFormation events
aws cloudformation describe-stack-events \
  --stack-name LingoLocalStack \
  --max-items 10

# Check IAM permissions
aws sts get-caller-identity
```

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Deploy Lambda Functions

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
      
      - name: Configure AWS Credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Build Lambda Layer
        run: |
          cd lambda/layers/shared-utils
          chmod +x build.sh
          ./build.sh
      
      - name: Build Lambda Functions
        run: |
          cd lambda
          for dir in translate cultural-analysis history cleanup; do
            cd $dir
            npm ci
            npm run build
            cd ..
          done
      
      - name: Deploy with CDK
        run: |
          cd infrastructure
          npm ci
          npm run build
          npx cdk deploy --require-approval never
```

## Performance Monitoring

### CloudWatch Dashboard

Create a dashboard to monitor cold starts:

```bash
aws cloudwatch put-dashboard \
  --dashboard-name LingoLocal-Performance \
  --dashboard-body file://dashboard.json
```

`dashboard.json`:
```json
{
  "widgets": [
    {
      "type": "metric",
      "properties": {
        "metrics": [
          ["AWS/Lambda", "Duration", {"stat": "Average"}],
          [".", ".", {"stat": "Maximum"}]
        ],
        "period": 300,
        "stat": "Average",
        "region": "us-east-1",
        "title": "Lambda Duration"
      }
    },
    {
      "type": "metric",
      "properties": {
        "metrics": [
          ["AWS/Lambda", "ProvisionedConcurrentExecutions"]
        ],
        "period": 300,
        "stat": "Average",
        "region": "us-east-1",
        "title": "Provisioned Concurrency"
      }
    }
  ]
}
```

## Cost Optimization

### Monitor Costs

```bash
# Get cost for Lambda service
aws ce get-cost-and-usage \
  --time-period Start=2024-01-01,End=2024-01-31 \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --filter file://filter.json

# filter.json
{
  "Dimensions": {
    "Key": "SERVICE",
    "Values": ["AWS Lambda"]
  }
}
```

### Reduce Costs

1. **Lower provisioned concurrency during off-hours**:
   - Use Application Auto Scaling
   - Schedule scaling based on traffic patterns

2. **Optimize memory allocation**:
   - Monitor actual memory usage
   - Reduce memory if consistently under-utilized

3. **Reduce retention period**:
   - Set CloudWatch Logs retention to 7 days
   - Archive old logs to S3

## Support

For deployment issues:
1. Check CloudFormation events
2. Review CloudWatch Logs
3. Verify IAM permissions
4. Check AWS service quotas
5. Contact AWS Support if needed
