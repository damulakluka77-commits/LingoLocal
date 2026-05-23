import {
  DynamoDBClient,
  PutItemCommand,
  GetItemCommand,
  QueryCommand,
  ProvisionedThroughputExceededException,
  ResourceNotFoundException,
} from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';

export class DynamoDBService {
  private client: DynamoDBClient;
  private maxRetries: number = 3;
  private baseDelay: number = 100; // milliseconds

  constructor() {
    this.client = new DynamoDBClient({
      region: process.env.AWS_REGION || 'eu-north-1',
    });
  }

  /**
   * Retry logic with exponential backoff for DynamoDB operations
   */
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;

        // Don't retry on non-retryable errors
        if (error instanceof ResourceNotFoundException) {
          console.error(`${operationName}: Resource not found`, error);
          throw error;
        }

        // Only retry on throughput exceeded errors
        if (!(error instanceof ProvisionedThroughputExceededException)) {
          throw error;
        }

        // Calculate delay with exponential backoff and jitter
        const delay =
          this.baseDelay * Math.pow(2, attempt) + Math.random() * 100;

        console.log(
          `${operationName}: Retry attempt ${attempt + 1}/${this.maxRetries} after ${delay}ms due to throughput exceeded`
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    console.error(
      `${operationName}: Failed after ${this.maxRetries} attempts`,
      lastError!
    );
    throw lastError!;
  }

  async putItem<T>(tableName: string, item: T): Promise<void> {
    await this.retryWithBackoff(async () => {
      const command = new PutItemCommand({
        TableName: tableName,
        Item: marshall(item, { removeUndefinedValues: true }),
      });

      await this.client.send(command);
    }, `putItem(${tableName})`);
  }

  async getItem<T>(
    tableName: string,
    key: Record<string, any>
  ): Promise<T | null> {
    return this.retryWithBackoff(async () => {
      const command = new GetItemCommand({
        TableName: tableName,
        Key: marshall(key),
      });

      const response = await this.client.send(command);
      return response.Item ? (unmarshall(response.Item) as T) : null;
    }, `getItem(${tableName})`);
  }

  async query<T>(
    tableName: string,
    keyCondition: string,
    values: Record<string, any>,
    indexName?: string
  ): Promise<T[]> {
    return this.retryWithBackoff(async () => {
      const command = new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: keyCondition,
        ExpressionAttributeValues: marshall(values),
        IndexName: indexName,
      });

      const response = await this.client.send(command);
      return response.Items?.map((item) => unmarshall(item) as T) || [];
    }, `query(${tableName})`);
  }
}
