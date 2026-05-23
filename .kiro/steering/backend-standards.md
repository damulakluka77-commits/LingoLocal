# Backend Development Standards

## AWS Serverless Architecture

### Core Principles
- **STRICTLY AWS Serverless**: All backend services MUST use AWS serverless offerings
- **Free Tier Compliance**: Architecture MUST stay within AWS Free Tier limits
- **No EC2 or RDS**: Use Lambda, DynamoDB, and other serverless services only

### AWS Services Stack
- **Compute**: AWS Lambda
- **API**: API Gateway (REST or HTTP API)
- **Database**: DynamoDB
- **AI/ML**: AWS Bedrock
- **Authentication**: AWS Cognito (if needed)
- **Storage**: S3 (if needed)
- **SDK**: AWS SDK v3 (modular imports)

## AWS Free Tier Limits

### Lambda
- 1 million free requests per month
- 400,000 GB-seconds of compute time per month
- Keep function memory at 128-512 MB when possible
- Optimize cold starts

### DynamoDB
- 25 GB of storage
- 25 read capacity units (RCU)
- 25 write capacity units (WCU)
- Use on-demand billing for unpredictable workloads

### API Gateway
- 1 million API calls per month (REST API)
- Use HTTP API for lower costs when possible

### Bedrock
- Monitor usage carefully - pricing varies by model
- Use efficient prompts to minimize token usage
- Implement caching for repeated queries

## Service Layer Architecture

### Directory Structure
```
src/
├── services/
│   ├── aws/
│   │   ├── dynamodb.service.ts
│   │   ├── bedrock.service.ts
│   │   ├── lambda.service.ts
│   │   └── s3.service.ts
│   ├── translation.service.ts
│   ├── cultural-context.service.ts
│   └── user.service.ts
```

### AWS SDK v3 Usage

#### Modular Imports (REQUIRED)
```typescript
// CORRECT: Import only what you need
import { DynamoDBClient, PutItemCommand, GetItemCommand } from '@aws-sdk/client-dynamodb';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

// INCORRECT: Don't import entire SDK
// import AWS from 'aws-sdk';
```

#### Client Configuration
```typescript
// src/services/aws/config.ts
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';

export const dynamoDBClient = new DynamoDBClient({
  region: process.env.VITE_AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.VITE_AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.VITE_AWS_SECRET_ACCESS_KEY!,
  },
});
```

### Service Abstraction Pattern

#### DynamoDB Service Example
```typescript
// src/services/aws/dynamodb.service.ts
import { DynamoDBClient, PutItemCommand, GetItemCommand, QueryCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';

export class DynamoDBService {
  constructor(private client: DynamoDBClient) {}

  async putItem<T>(tableName: string, item: T): Promise<void> {
    const command = new PutItemCommand({
      TableName: tableName,
      Item: marshall(item),
    });
    await this.client.send(command);
  }

  async getItem<T>(tableName: string, key: Record<string, any>): Promise<T | null> {
    const command = new GetItemCommand({
      TableName: tableName,
      Key: marshall(key),
    });
    const response = await this.client.send(command);
    return response.Item ? (unmarshall(response.Item) as T) : null;
  }

  async query<T>(tableName: string, keyCondition: string, values: Record<string, any>): Promise<T[]> {
    const command = new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: keyCondition,
      ExpressionAttributeValues: marshall(values),
    });
    const response = await this.client.send(command);
    return response.Items?.map(item => unmarshall(item) as T) || [];
  }
}
```

#### Bedrock Service Example
```typescript
// src/services/aws/bedrock.service.ts
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

export class BedrockService {
  constructor(private client: BedrockRuntimeClient) {}

  async invokeModel(prompt: string, modelId: string = 'anthropic.claude-v2'): Promise<string> {
    const command = new InvokeModelCommand({
      modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        prompt: `\n\nHuman: ${prompt}\n\nAssistant:`,
        max_tokens_to_sample: 500,
        temperature: 0.7,
      }),
    });

    const response = await this.client.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    return responseBody.completion;
  }
}
```

### Feature Service Pattern
```typescript
// src/services/translation.service.ts
import { DynamoDBService } from './aws/dynamodb.service';
import { BedrockService } from './aws/bedrock.service';

export class TranslationService {
  constructor(
    private dynamoDB: DynamoDBService,
    private bedrock: BedrockService
  ) {}

  async translateText(text: string, targetLanguage: string, culturalContext?: string): Promise<Translation> {
    // Use Bedrock for translation
    const prompt = this.buildTranslationPrompt(text, targetLanguage, culturalContext);
    const translatedText = await this.bedrock.invokeModel(prompt);

    // Store in DynamoDB
    const translation: Translation = {
      id: crypto.randomUUID(),
      originalText: text,
      translatedText,
      targetLanguage,
      culturalContext,
      timestamp: Date.now(),
    };

    await this.dynamoDB.putItem('translations', translation);
    return translation;
  }

  private buildTranslationPrompt(text: string, language: string, context?: string): string {
    return `Translate the following text to ${language}${context ? ` with cultural context: ${context}` : ''}:\n\n${text}`;
  }
}
```

## Lambda Function Structure

### Handler Pattern
```typescript
// lambda/translate/index.ts
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { TranslationService } from '../../src/services/translation.service';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const { text, targetLanguage, culturalContext } = JSON.parse(event.body || '{}');

    const translationService = new TranslationService(/* inject dependencies */);
    const result = await translationService.translateText(text, targetLanguage, culturalContext);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify(result),
    };
  } catch (error) {
    console.error('Translation error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Translation failed' }),
    };
  }
};
```

## DynamoDB Table Design

### Single Table Design Principles
- Use single table design when possible to minimize costs
- Leverage composite keys and GSIs efficiently
- Design access patterns before creating tables

### Example Schema
```typescript
// Translation Table
{
  PK: 'USER#${userId}',
  SK: 'TRANSLATION#${timestamp}',
  id: string,
  originalText: string,
  translatedText: string,
  targetLanguage: string,
  culturalContext?: string,
  timestamp: number,
}

// GSI for language-based queries
{
  GSI1PK: 'LANGUAGE#${targetLanguage}',
  GSI1SK: 'TRANSLATION#${timestamp}',
}
```

## Error Handling

### Service Layer Errors
```typescript
export class ServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}

// Usage
throw new ServiceError('Translation not found', 'TRANSLATION_NOT_FOUND', 404);
```

## Environment Variables

### Required Variables
```env
# AWS Configuration
VITE_AWS_REGION=us-east-1
VITE_AWS_ACCESS_KEY_ID=your_access_key
VITE_AWS_SECRET_ACCESS_KEY=your_secret_key

# DynamoDB Tables
VITE_DYNAMODB_TRANSLATIONS_TABLE=lingolocal-translations
VITE_DYNAMODB_USERS_TABLE=lingolocal-users

# Bedrock Configuration
VITE_BEDROCK_MODEL_ID=anthropic.claude-v2

# API Gateway
VITE_API_GATEWAY_URL=https://your-api.execute-api.us-east-1.amazonaws.com
```

## Cost Optimization

### Lambda Optimization
- Keep functions small and focused
- Minimize cold start times
- Use appropriate memory allocation
- Implement connection pooling for DynamoDB

### DynamoDB Optimization
- Use batch operations when possible
- Implement efficient query patterns
- Avoid scans - use queries with proper indexes
- Monitor RCU/WCU usage

### Bedrock Optimization
- Cache frequent translations
- Use efficient prompts
- Implement rate limiting
- Consider prompt engineering to reduce token usage
