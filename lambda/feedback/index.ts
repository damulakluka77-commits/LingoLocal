import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const FEEDBACK_TABLE = process.env.FEEDBACK_TABLE || 'lingolocal-feedback';

interface FeedbackRequest {
  translationId: string;
  userId?: string;
  rating?: number;
  comment?: string;
  issueType?: 'TRANSLATION_QUALITY' | 'CULTURAL_CONTEXT' | 'TECHNICAL' | 'OTHER';
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('Feedback Lambda invoked', { path: event.path, method: event.httpMethod });

  try {
    if (event.httpMethod !== 'POST') {
      return {
        statusCode: 405,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'Method not allowed' }),
      };
    }

    const request: FeedbackRequest = JSON.parse(event.body || '{}');

    // Validate input
    if (!request.translationId) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ error: 'translationId is required' }),
      };
    }

    const feedbackId = `FEEDBACK#${Date.now()}#${Math.random().toString(36).substring(7)}`;
    const timestamp = Date.now();

    // Store feedback in DynamoDB
    await docClient.send(
      new PutCommand({
        TableName: FEEDBACK_TABLE,
        Item: {
          PK: `TRANSLATION#${request.translationId}`,
          SK: feedbackId,
          GSI1PK: request.issueType || 'OTHER',
          GSI1SK: `FEEDBACK#${timestamp}`,
          id: feedbackId,
          translationId: request.translationId,
          userId: request.userId,
          rating: request.rating,
          comment: request.comment,
          issueType: request.issueType || 'OTHER',
          timestamp,
          createdAt: new Date().toISOString(),
        },
      })
    );

    console.log('Feedback stored successfully', { feedbackId, translationId: request.translationId });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        success: true,
        feedbackId,
        message: 'Feedback submitted successfully',
      }),
    };
  } catch (error) {
    console.error('Feedback Lambda error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        error: 'Failed to submit feedback',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};
