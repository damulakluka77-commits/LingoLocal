# AWS SDK v3 Configuration Guide

This document explains how AWS SDK v3 is configured and used in the LingoLocal Lambda functions.

## Overview

LingoLocal uses AWS SDK v3 with modular imports to optimize Lambda function performance and reduce cold start times. This approach provides:

- **Smaller bundle sizes**: Only import the specific clients and commands you need
- **Faster cold starts**: Less code to load means faster Lambda initialization
- **Better tree-shaking**: Unused code is automatically removed during bundling
- **Modern JavaScript**: Native Promise support, async/await, and TypeScript types

## Modular Import Pattern

### AWS SDK v3 (Current - ✅ Recommended)

```typescript
// Import only what you need
import { DynamoDBClient, PutItemCommand, GetItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';

// Create client
const client = new DynamoDBClient({ region: 'us-east-1' });

// Use commands
const command = new PutItemCommand({
  TableName: 'my-table',
  Item: marshall({ id: '123', name: 'John' }),
});

await client.send(command);
```

### AWS SDK v2 (Legacy - ❌ Not Used)

```typescript
// Imports entire SDK (large bundle)
import AWS from 'aws-sdk';

// Create service
const dynamodb = new AWS.DynamoDB({ region: 'us-east-1' });

// Use callbacks or promises
await dynamodb.putItem({
  TableName: 'my-table',
  Item: AWS.DynamoDB.Converter.marshall({ id: '123', name: 'John' }),
}).promise();
```

## Configured Services

### 1. DynamoDB Client

**Location**: `lambda/translate/services/dynamodb.service.ts`

**Packages Used**:
- `@aws-sdk/client-dynamodb` - Core DynamoDB client
- `@aws-sdk/util-dynamodb` - Marshall/unmarshall utilities

**Configuration**:
```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { getAwsRegion } from '../../shared/env';

const client = new DynamoDBClient({
  region: getAwsRegion(), // Uses AWS_REGION env var or defaults to us-east-1
});
```

**Commands Used**:
- `PutItemCommand` - Store items in DynamoDB
- `GetItemCommand` - Retrieve items by key
- `QueryCommand` - Query items with conditions

**Features**:
- Exponential backoff retry logic for `ProvisionedThroughputExceededException`
- Automatic marshalling/unmarshalling of JavaScript objects
- Type-safe operations with TypeScript generics

### 2. Bedrock Runtime Client

**Location**: `lambda/translate/services/bedrock.service.ts`

**Packages Used**:
- `@aws-sdk/client-bedrock-runtime` - Bedrock model invocation

**Configuration**:
```typescript
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

const client = new BedrockRuntimeClient({
  region: 'us-east-1', // Bedrock is region-specific
});
```

**Commands Used**:
- `InvokeModelCommand` - Invoke Bedrock models (Claude, etc.)

**Features**:
- Request/response caching with 1-hour TTL
- Exponential backoff retry for `ThrottlingException`
- Support for multiple model IDs

### 3. Cognito Client (Frontend)

**Location**: Frontend authentication service (future implementation)

**Packages Used**:
- `@aws-sdk/client-cognito-identity-provider` - Cognito authentication

**Configuration**:
```typescript
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { config } from '@/lib/config';

const client = new CognitoIdentityProviderClient({
  region: config.cognito.region,
});
```

## Environment Configuration

### Lambda Functions

Lambda functions receive AWS configuration from environment variables set by the CDK stack:

```typescript
// Automatically set by Lambda runtime
process.env.AWS_REGION // e.g., 'us-east-1'

// Set by CDK stack
process.env.TRANSLATIONS_TABLE // e.g., 'lingolocal-translations'
process.env.CULTURAL_LEXICON_TABLE // e.g., 'lingolocal-cultural-lexicon'
```

### Using Environment Configuration

```typescript
import { getAwsRegion, getTableName } from '../shared/env';

// Get AWS region with fallback
const region = getAwsRegion(); // Returns AWS_REGION or 'us-east-1'

// Get table name with validation
const tableName = getTableName('TRANSLATIONS_TABLE'); // Throws if not set
```

## Error Handling

### DynamoDB Errors

```typescript
import {
  ProvisionedThroughputExceededException,
  ResourceNotFoundException,
} from '@aws-sdk/client-dynamodb';

try {
  await client.send(command);
} catch (error) {
  if (error instanceof ProvisionedThroughputExceededException) {
    // Retry with exponential backoff
  } else if (error instanceof ResourceNotFoundException) {
    // Table doesn't exist - don't retry
  } else {
    // Unknown error
  }
}
```

### Bedrock Errors

```typescript
import {
  ThrottlingException,
  ModelTimeoutException,
} from '@aws-sdk/client-bedrock-runtime';

try {
  await client.send(command);
} catch (error) {
  if (error instanceof ThrottlingException) {
    // Rate limited - retry with backoff
  } else if (error instanceof ModelTimeoutException) {
    // Model took too long - retry or fail
  }
}
```

## Performance Optimization

### 1. Client Reuse

**✅ Good**: Create client once and reuse
```typescript
class DynamoDBService {
  private client: DynamoDBClient;

  constructor() {
    this.client = new DynamoDBClient({ region: 'us-east-1' });
  }

  async putItem(item: any) {
    await this.client.send(new PutItemCommand({ /* ... */ }));
  }
}
```

**❌ Bad**: Create new client for each operation
```typescript
async function putItem(item: any) {
  const client = new DynamoDBClient({ region: 'us-east-1' }); // Creates new client every time
  await client.send(new PutItemCommand({ /* ... */ }));
}
```

### 2. Lambda Layers

Shared utilities are packaged in a Lambda Layer to reduce cold start times:

```
lambda/layers/shared-utils/
└── nodejs/
    ├── logger.ts
    └── env.ts
```

**Benefits**:
- Shared code is loaded once across all Lambda functions
- Reduces individual Lambda package sizes
- Faster cold starts

### 3. Caching

**Bedrock Response Caching**:
```typescript
private cache: Map<string, { response: string; timestamp: number }>;

async invokeModel(prompt: string): Promise<string> {
  const cacheKey = `${modelId}:${prompt}`;
  const cached = this.cache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < 3600000) {
    return cached.response; // Return cached response
  }

  // Invoke model and cache result
  const response = await this.client.send(command);
  this.cache.set(cacheKey, { response, timestamp: Date.now() });
  return response;
}
```

## Package Installation

### Lambda Functions

Each Lambda function has its own `package.json`:

```bash
cd lambda/translate
npm install @aws-sdk/client-dynamodb @aws-sdk/util-dynamodb @aws-sdk/client-bedrock-runtime
```

### Frontend

```bash
npm install @aws-sdk/client-cognito-identity-provider
```

## Bundle Size Comparison

### AWS SDK v3 (Modular)
```
@aws-sdk/client-dynamodb: ~150 KB
@aws-sdk/util-dynamodb: ~20 KB
@aws-sdk/client-bedrock-runtime: ~100 KB
Total: ~270 KB
```

### AWS SDK v2 (Monolithic)
```
aws-sdk: ~50 MB (entire SDK)
```

**Result**: 99.5% reduction in bundle size!

## Migration from SDK v2 to v3

If you need to migrate code from AWS SDK v2 to v3:

### DynamoDB

**v2**:
```typescript
import AWS from 'aws-sdk';
const dynamodb = new AWS.DynamoDB({ region: 'us-east-1' });

await dynamodb.putItem({
  TableName: 'my-table',
  Item: AWS.DynamoDB.Converter.marshall(item),
}).promise();
```

**v3**:
```typescript
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';

const client = new DynamoDBClient({ region: 'us-east-1' });

await client.send(new PutItemCommand({
  TableName: 'my-table',
  Item: marshall(item),
}));
```

### Bedrock

**v2**: Not available (Bedrock is SDK v3 only)

**v3**:
```typescript
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

const client = new BedrockRuntimeClient({ region: 'us-east-1' });

await client.send(new InvokeModelCommand({
  modelId: 'anthropic.claude-3-sonnet',
  body: JSON.stringify({ /* ... */ }),
}));
```

## Testing

### Mocking AWS SDK v3

```typescript
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';

const dynamoMock = mockClient(DynamoDBClient);

// Mock successful response
dynamoMock.on(PutItemCommand).resolves({});

// Mock error
dynamoMock.on(PutItemCommand).rejects(new Error('Table not found'));
```

## Best Practices

1. **Import only what you need**: Use modular imports
2. **Reuse clients**: Create once, use many times
3. **Handle errors**: Implement retry logic for transient failures
4. **Use TypeScript**: Leverage built-in type definitions
5. **Configure region explicitly**: Don't rely on defaults
6. **Cache responses**: Reduce API calls and costs
7. **Use Lambda Layers**: Share common code across functions
8. **Monitor performance**: Track cold start times and execution duration

## Resources

- [AWS SDK v3 Documentation](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)
- [AWS SDK v3 Migration Guide](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/migrating-to-v3.html)
- [DynamoDB Client Documentation](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-dynamodb/)
- [Bedrock Runtime Client Documentation](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-bedrock-runtime/)
- [Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
