"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const util_dynamodb_1 = require("@aws-sdk/util-dynamodb");
const dynamoDBClient = new client_dynamodb_1.DynamoDBClient({
    region: process.env.AWS_REGION,
});
const TRANSLATIONS_TABLE = process.env.TRANSLATIONS_TABLE || 'lingolocal-translations';
const handler = async (event) => {
    console.log('History Lambda invoked', { event });
    try {
        const method = event.requestContext.http.method;
        if (method === 'GET') {
            return await handleGetHistory(event);
        }
        else if (method === 'DELETE') {
            return await handleDeleteTranslation(event);
        }
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Method not allowed' }),
        };
    }
    catch (error) {
        console.error('History error:', error);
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
exports.handler = handler;
async function handleGetHistory(event) {
    const userId = event.queryStringParameters?.userId || 'anonymous';
    const limit = parseInt(event.queryStringParameters?.limit || '50');
    const command = new client_dynamodb_1.QueryCommand({
        TableName: TRANSLATIONS_TABLE,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: (0, util_dynamodb_1.marshall)({
            ':pk': `USER#${userId}`,
        }),
        Limit: limit,
        ScanIndexForward: false, // Most recent first
    });
    const response = await dynamoDBClient.send(command);
    const translations = response.Items?.map((item) => (0, util_dynamodb_1.unmarshall)(item)) || [];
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
async function handleDeleteTranslation(event) {
    const translationId = event.pathParameters?.id;
    const userId = event.queryStringParameters?.userId || 'anonymous';
    if (!translationId) {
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
    const queryCommand = new client_dynamodb_1.QueryCommand({
        TableName: TRANSLATIONS_TABLE,
        KeyConditionExpression: 'PK = :pk',
        FilterExpression: 'id = :id',
        ExpressionAttributeValues: (0, util_dynamodb_1.marshall)({
            ':pk': `USER#${userId}`,
            ':id': translationId,
        }),
        Limit: 1,
    });
    const queryResponse = await dynamoDBClient.send(queryCommand);
    if (!queryResponse.Items || queryResponse.Items.length === 0) {
        return {
            statusCode: 404,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Translation not found' }),
        };
    }
    const translation = (0, util_dynamodb_1.unmarshall)(queryResponse.Items[0]);
    // Delete the translation using the correct PK and SK
    const deleteCommand = new client_dynamodb_1.DeleteItemCommand({
        TableName: TRANSLATIONS_TABLE,
        Key: (0, util_dynamodb_1.marshall)({
            PK: translation.PK,
            SK: translation.SK,
        }),
    });
    await dynamoDBClient.send(deleteCommand);
    return {
        statusCode: 200,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({ message: 'Translation deleted successfully' }),
    };
}
