# LingoLocal Infrastructure

This directory contains the AWS CDK infrastructure code for LingoLocal.

## Prerequisites

- Node.js 18.x or later
- AWS CLI configured with appropriate credentials
- AWS CDK CLI installed (`npm install -g aws-cdk`)

## Setup

1. Install dependencies:
```bash
cd infrastructure
npm install
```

2. Install Lambda dependencies:
```bash
cd ../lambda/translate && npm install
cd ../cultural-analysis && npm install
cd ../history && npm install
```

3. Build TypeScript:
```bash
cd ../../infrastructure
npm run build
```

## Deployment

1. Bootstrap CDK (first time only):
```bash
cdk bootstrap
```

2. Deploy the stack:
```bash
cdk deploy
```

3. View the outputs for API endpoint and table names.

## Architecture

### DynamoDB Tables

1. **Translations Table** (`lingolocal-translations`)
   - PK: `USER#{userId}`
   - SK: `TRANSLATION#{timestamp}`
   - GSI1: Language pair queries
   - TTL: 90 days automatic deletion
   - Encryption: AWS managed

2. **Cultural Lexicon Table** (`lingolocal-cultural-lexicon`)
   - PK: `PHRASE#{normalizedPhrase}`
   - SK: `LANG#{sourceLanguage}#{targetLanguage}`
   - GSI1: Category and usage count queries
   - Encryption: AWS managed

3. **Users Table** (`lingolocal-users`)
   - PK: `USER#{userId}`
   - SK: `PROFILE`
   - Encryption: AWS managed

### Lambda Functions

1. **Translation Lambda** (`lingolocal-translation`)
   - Handler: POST /translations
   - Memory: 512MB
   - Timeout: 30s
   - Integrates with Amazon Bedrock for translation

2. **Cultural Analysis Lambda** (`lingolocal-cultural-analysis`)
   - Handler: Cultural context analysis
   - Memory: 512MB
   - Timeout: 30s
   - Integrates with Amazon Bedrock for cultural analysis

3. **History Lambda** (`lingolocal-history`)
   - Handler: GET /history, DELETE /translations/{id}
   - Memory: 512MB
   - Timeout: 30s
   - Manages translation history

### API Gateway

- HTTP API (cost-efficient)
- CORS enabled for all origins
- Routes:
  - POST /translations
  - GET /history
  - DELETE /translations/{id}

### Cognito

- User Pool for authentication
- Email-based sign-in
- Password policy enforced
- OAuth 2.0 support

## Environment Variables

Lambda functions use the following environment variables:
- `TRANSLATIONS_TABLE`: DynamoDB translations table name
- `CULTURAL_LEXICON_TABLE`: DynamoDB cultural lexicon table name
- `AWS_REGION`: AWS region

## Cleanup

To delete all resources:
```bash
cdk destroy
```

## Notes

- All resources are configured with `RemovalPolicy.DESTROY` for development
- Change to `RemovalPolicy.RETAIN` for production
- Billing mode is PAY_PER_REQUEST (on-demand) to stay within AWS Free Tier
- Encryption at rest is enabled for all DynamoDB tables
