import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import {
  DynamoDBClient,
  QueryCommand,
  DeleteItemCommand,
} from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { createLogger } from './utils/logger';

const dynamoDBClient = new DynamoDBClient({
  region: process.env.AWS_REGION,
});

const TRANSLATIONS_TABLE = process.env.TRANSLATIONS_TABLE || 'lingolocal-translations';

interface HistoryRequest {
  userId: string;
  limit?: number;
  searchQuery?: string;
  languageFilter?: {
    source?: string;
    target?: string;
  };
}

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  const startTime = Date.now();
  const logger = createLogger(event);
  
  logger.logRequestStart(
    event.requestContext.http.method,
    event.requestContext.http.path
  );

  try {
    const method = event.requestContext.http.method;

    logger.info('History request received', { method });

    if (method === 'GET') {
      return await handleGetHistory(event, logger, startTime);
    } else if (method === 'DELETE') {
      return await handleDeleteTranslation(event, logger, startTime);
    }

    logger.warn('Method not allowed', { method });
    const duration = Date.now() - startTime;
    logger.logRequestComplete(405, duration);

    return {
      statusCode: 405,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    
    // Log critical error with full context (Requirement 11.5)
    logger.error(
      'History request failed',
      error instanceof Error ? error : new Error(String(error)),
      {
        duration,
        method: event.requestContext.http.method,
      }
    );

    logger.logRequestComplete(500, duration);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        error: 'Operation failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};

async function handleGetHistory(
  event: APIGatewayProxyEventV2,
  logger: any,
  startTime: number
): Promise<APIGatewayProxyResultV2> {
  const userId = event.queryStringParameters?.userId || 'anonymous';
  const limit = parseInt(event.queryStringParameters?.limit || '50');

  logger.info('Fetching translation history', { userId, limit });

  const command = new QueryCommand({
    TableName: TRANSLATIONS_TABLE,
    KeyConditionExpression: 'PK = :pk',
    ExpressionAttributeValues: marshall({
      ':pk': `USER#${userId}`,
    }),
    Limit: limit,
    ScanIndexForward: false, // Most recent first
  });

  const response = await dynamoDBClient.send(command);
  const translations = response.Items?.map((item) => unmarshall(item)) || [];

  logger.info('Translation history retrieved', {
    count: translations.length,
  });

  const duration = Date.now() - startTime;
  logger.logRequestComplete(200, duration);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({
      translations,
      count: translations.length,
    }),
  };
}

async function handleDeleteTranslation(
  event: APIGatewayProxyEventV2,
  logger: any,
  startTime: number
): Promise<APIGatewayProxyResultV2> {
  const translationId = event.pathParameters?.id;
  const userId = event.queryStringParameters?.userId || 'anonymous';

  logger.info('Deleting translation', { translationId, userId });

  if (!translationId) {
    logger.warn('Validation failed: Translation ID is required');
    const duration = Date.now() - startTime;
    logger.logRequestComplete(400, duration);

    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Translation ID is required' }),
    };
  }

  // Query to find the translation by ID to get the correct SK (timestamp)
  const queryCommand = new QueryCommand({
    TableName: TRANSLATIONS_TABLE,
    KeyConditionExpression: 'PK = :pk',
    FilterExpression: 'id = :id',
    ExpressionAttributeValues: marshall({
      ':pk': `USER#${userId}`,
      ':id': translationId,
    }),
    Limit: 1,
  });

  const queryResponse = await dynamoDBClient.send(queryCommand);

  if (!queryResponse.Items || queryResponse.Items.length === 0) {
    logger.warn('Translation not found', { translationId });
    const duration = Date.now() - startTime;
    logger.logRequestComplete(404, duration);

    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Translation not found' }),
    };
  }

  const translation = unmarshall(queryResponse.Items[0]);

  // Delete the translation using the correct PK and SK
  const deleteCommand = new DeleteItemCommand({
    TableName: TRANSLATIONS_TABLE,
    Key: marshall({
      PK: translation.PK,
      SK: translation.SK,
    }),
  });

  await dynamoDBClient.send(deleteCommand);

  logger.info('Translation deleted successfully', { translationId });

  const duration = Date.now() - startTime;
  logger.logRequestComplete(200, duration);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({ message: 'Translation deleted successfully' }),
  };
}
