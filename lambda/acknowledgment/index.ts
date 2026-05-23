/**
 * Acknowledgment Lambda Function
 * 
 * Handles logging of sensitivity alert acknowledgments with cultural metadata.
 * 
 * Features:
 * - Store acknowledgment logs in DynamoDB
 * - Include Nigerian cultural context metadata
 * - Track respect protocol acknowledgments
 * - Store regional context with acknowledgments
 * 
 * Requirements: 16.6
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { Logger, createLogger } from './utils/logger';

// Initialize DynamoDB client
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

const ACKNOWLEDGMENTS_TABLE = process.env.ACKNOWLEDGMENTS_TABLE_NAME || 'lingolocal-acknowledgments';

interface AlertAcknowledgmentLog {
  alertId: string;
  topic: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  timestamp: number;
  userId?: string;
  // Nigerian cultural metadata
  language?: 'ha' | 'yo' | 'ig' | string;
  culturalContext?: {
    respectProtocol?: string;
    regionalContext?: string;
    alertType?: string;
  };
}

interface AcknowledgmentRecord {
  PK: string; // USER#${userId}
  SK: string; // ACKNOWLEDGMENT#${timestamp}
  id: string;
  alertId: string;
  topic: string;
  severity: string;
  timestamp: number;
  userId: string;
  language?: string;
  culturalContext?: {
    respectProtocol?: string;
    regionalContext?: string;
    alertType?: string;
  };
  TTL: number; // Auto-delete after 90 days
}

/**
 * Store acknowledgment log in DynamoDB
 */
async function storeAcknowledgment(
  log: AlertAcknowledgmentLog,
  logger: Logger
): Promise<void> {
  const userId = log.userId || 'anonymous';
  const timestamp = log.timestamp || Date.now();
  
  const record: AcknowledgmentRecord = {
    PK: `USER#${userId}`,
    SK: `ACKNOWLEDGMENT#${timestamp}`,
    id: `${userId}-${timestamp}`,
    alertId: log.alertId,
    topic: log.topic,
    severity: log.severity,
    timestamp,
    userId,
    language: log.language,
    culturalContext: log.culturalContext,
    TTL: Math.floor(Date.now() / 1000) + (90 * 24 * 60 * 60), // 90 days from now
  };

  logger.info('Storing acknowledgment log', {
    userId,
    alertId: log.alertId,
    language: log.language,
    respectProtocol: log.culturalContext?.respectProtocol,
    regionalContext: log.culturalContext?.regionalContext,
    alertType: log.culturalContext?.alertType,
  });

  const command = new PutCommand({
    TableName: ACKNOWLEDGMENTS_TABLE,
    Item: record,
  });

  await docClient.send(command);

  logger.info('Acknowledgment log stored successfully', {
    recordId: record.id,
  });
}

/**
 * Lambda handler
 */
export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  const logger = createLogger(event);
  const startTime = Date.now();

  logger.logRequestStart('POST', '/acknowledgments', event.body);

  try {
    // Parse request body
    if (!event.body) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({
          error: 'Request body is required',
        }),
      };
    }

    const log: AlertAcknowledgmentLog = JSON.parse(event.body);

    // Validate required fields
    if (!log.alertId) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({
          error: 'alertId is required',
        }),
      };
    }

    if (!log.topic) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({
          error: 'topic is required',
        }),
      };
    }

    if (!log.severity) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({
          error: 'severity is required',
        }),
      };
    }

    // Store the acknowledgment
    await storeAcknowledgment(log, logger);

    const duration = Date.now() - startTime;
    logger.logRequestComplete(200, duration);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        message: 'Acknowledgment logged successfully',
      }),
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    logger.error('Failed to log acknowledgment', error as Error, {
      duration,
    });

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        error: 'Failed to log acknowledgment',
        message: (error as Error).message,
      }),
    };
  }
};
