# Deployment Standards

## Deployment Architecture

### Infrastructure as Code
- **Tool**: AWS CDK or Serverless Framework
- **Language**: TypeScript (for AWS CDK)
- **Version Control**: All infrastructure code in Git

### Environments
- **Development**: Local development with AWS LocalStack (optional)
- **Staging**: AWS Free Tier resources for testing
- **Production**: AWS Free Tier resources with monitoring

## AWS CDK Setup (Recommended)

### Project Structure
```
infrastructure/
├── bin/
│   └── app.ts              # CDK app entry point
├── lib/
│   ├── api-stack.ts        # API Gateway + Lambda
│   ├── database-stack.ts   # DynamoDB tables
│   ├── bedrock-stack.ts    # Bedrock configuration
│   └── frontend-stack.ts   # S3 + CloudFront (if needed)
├── cdk.json
└── package.json
```

### Example Stack
```typescript
// lib/api-stack.ts
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';

export class ApiStack extends cdk.Stack {
  constructor(scope: cdk.App, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB Table
    const translationsTable = new dynamodb.Table(this, 'TranslationsTable', {
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Lambda Function
    const translateFunction = new lambda.Function(this, 'TranslateFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/translate'),
      environment: {
        TRANSLATIONS_TABLE: translationsTable.tableName,
      },
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
    });

    // Grant permissions
    translationsTable.grantReadWriteData(translateFunction);

    // API Gateway
    const api = new apigateway.RestApi(this, 'LingoLocalApi', {
      restApiName: 'LingoLocal API',
      description: 'API for LingoLocal translation service',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
      },
    });

    const translations = api.root.addResource('translations');
    translations.addMethod('POST', new apigateway.LambdaIntegration(translateFunction));
  }
}
```

## Serverless Framework Alternative

### serverless.yml
```yaml
service: lingolocal

provider:
  name: aws
  runtime: nodejs18.x
  region: us-east-1
  stage: ${opt:stage, 'dev'}
  environment:
    TRANSLATIONS_TABLE: ${self:service}-translations-${self:provider.stage}
  iam:
    role:
      statements:
        - Effect: Allow
          Action:
            - dynamodb:PutItem
            - dynamodb:GetItem
            - dynamodb:Query
          Resource: !GetAtt TranslationsTable.Arn
        - Effect: Allow
          Action:
            - bedrock:InvokeModel
          Resource: '*'

functions:
  translate:
    handler: lambda/translate/index.handler
    events:
      - http:
          path: translations
          method: post
          cors: true

resources:
  Resources:
    TranslationsTable:
      Type: AWS::DynamoDB::Table
      Properties:
        TableName: ${self:provider.environment.TRANSLATIONS_TABLE}
        BillingMode: PAY_PER_REQUEST
        AttributeDefinitions:
          - AttributeName: PK
            AttributeType: S
          - AttributeName: SK
            AttributeType: S
        KeySchema:
          - AttributeName: PK
            KeyType: HASH
          - AttributeName: SK
            KeyType: RANGE
```

## Frontend Deployment

### Vite Build Configuration
```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          query: ['@tanstack/react-query'],
          aws: ['@aws-sdk/client-dynamodb', '@aws-sdk/client-bedrock-runtime'],
        },
      },
    },
  },
});
```

### Deployment Options

#### Option 1: S3 + CloudFront (Recommended)
```bash
# Build frontend
npm run build

# Deploy to S3
aws s3 sync dist/ s3://lingolocal-frontend --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths "/*"
```

#### Option 2: Netlify/Vercel (Alternative)
- Connect GitHub repository
- Configure build command: `npm run build`
- Configure publish directory: `dist`
- Set environment variables in platform settings

## Environment Configuration

### Development
```env
# .env.development
VITE_AWS_REGION=us-east-1
VITE_API_GATEWAY_URL=http://localhost:3000
VITE_DYNAMODB_ENDPOINT=http://localhost:8000
```

### Production
```env
# .env.production
VITE_AWS_REGION=us-east-1
VITE_API_GATEWAY_URL=https://api.lingolocal.com
VITE_DYNAMODB_TRANSLATIONS_TABLE=lingolocal-translations-prod
```

## CI/CD Pipeline

### GitHub Actions Example
```yaml
# .github/workflows/deploy.yml
name: Deploy LingoLocal

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build

  deploy-backend:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      - name: Deploy with CDK
        run: |
          cd infrastructure
          npm ci
          npm run cdk deploy -- --all --require-approval never

  deploy-frontend:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - name: Deploy to S3
        run: |
          aws s3 sync dist/ s3://lingolocal-frontend --delete
          aws cloudfront create-invalidation --distribution-id ${{ secrets.CLOUDFRONT_DIST_ID }} --paths "/*"
```

## Monitoring and Logging

### CloudWatch Logs
- All Lambda functions automatically log to CloudWatch
- Set appropriate log retention periods (7-14 days for Free Tier)
- Use structured logging for easier querying

### Lambda Logging Best Practices
```typescript
// Use structured logging
export const handler = async (event: APIGatewayProxyEvent) => {
  console.log(JSON.stringify({
    level: 'INFO',
    message: 'Translation request received',
    requestId: event.requestContext.requestId,
    timestamp: new Date().toISOString(),
  }));

  try {
    // Process request
  } catch (error) {
    console.error(JSON.stringify({
      level: 'ERROR',
      message: 'Translation failed',
      error: error.message,
      requestId: event.requestContext.requestId,
      timestamp: new Date().toISOString(),
    }));
    throw error;
  }
};
```

### CloudWatch Alarms
```typescript
// CDK example for setting up alarms
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';

const errorAlarm = new cloudwatch.Alarm(this, 'TranslationErrors', {
  metric: translateFunction.metricErrors(),
  threshold: 10,
  evaluationPeriods: 1,
  alarmDescription: 'Alert when translation function has too many errors',
});
```

## Cost Monitoring

### AWS Budgets
- Set up budget alerts for Free Tier usage
- Monitor Lambda invocations
- Track DynamoDB read/write capacity
- Monitor Bedrock API calls

### Cost Optimization Checklist
- [ ] Lambda functions use appropriate memory allocation
- [ ] DynamoDB uses on-demand billing or provisioned with auto-scaling
- [ ] CloudWatch log retention is set appropriately
- [ ] Unused resources are cleaned up
- [ ] API Gateway caching is enabled where appropriate

## Rollback Strategy

### Lambda Versions and Aliases
```typescript
// CDK example
const version = translateFunction.currentVersion;
const alias = new lambda.Alias(this, 'TranslateFunctionAlias', {
  aliasName: 'prod',
  version,
});

// Use alias in API Gateway
translations.addMethod('POST', new apigateway.LambdaIntegration(alias));
```

### Database Backups
- Enable point-in-time recovery for DynamoDB tables
- Regular backups for critical data
- Test restore procedures

## Security

### IAM Roles
- Use least privilege principle
- Separate roles for different functions
- Never use root credentials

### API Security
```typescript
// Add API key authentication
const apiKey = api.addApiKey('LingoLocalApiKey');
const plan = api.addUsagePlan('UsagePlan', {
  name: 'Basic',
  throttle: {
    rateLimit: 100,
    burstLimit: 200,
  },
  quota: {
    limit: 10000,
    period: apigateway.Period.MONTH,
  },
});
plan.addApiKey(apiKey);
```

### Environment Secrets
- Use AWS Secrets Manager for sensitive data
- Never commit secrets to Git
- Rotate credentials regularly

## Health Checks

### API Health Endpoint
```typescript
// lambda/health/index.ts
export const handler = async () => {
  return {
    statusCode: 200,
    body: JSON.stringify({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.APP_VERSION,
    }),
  };
};
```

## Deployment Checklist

### Pre-Deployment
- [ ] All tests pass
- [ ] Code review completed
- [ ] Environment variables configured
- [ ] Database migrations ready (if any)
- [ ] Backup current production state

### Deployment
- [ ] Deploy backend infrastructure
- [ ] Run database migrations
- [ ] Deploy Lambda functions
- [ ] Deploy frontend
- [ ] Verify health checks

### Post-Deployment
- [ ] Monitor CloudWatch logs
- [ ] Check error rates
- [ ] Verify key functionality
- [ ] Monitor costs
- [ ] Update documentation
