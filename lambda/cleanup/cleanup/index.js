"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const util_dynamodb_1 = require("@aws-sdk/util-dynamodb");
const logger_1 = require("/opt/nodejs/logger");
const dynamoDBClient = new client_dynamodb_1.DynamoDBClient({
    region: process.env.AWS_REGION || 'us-east-1',
});
const TRANSLATIONS_TABLE = process.env.TRANSLATIONS_TABLE_NAME || 'lingolocal-translations';
/**
 * Cleanup Lambda for expired translations
 *
 * This Lambda function runs periodically to clean up any expired translations
 * that may not have been automatically deleted by DynamoDB TTL.
 *
 * DynamoDB TTL typically deletes items within 48 hours of expiration, but this
 * Lambda provides additional cleanup for edge cases and immediate cleanup needs.
 *
 * Validates: Requirements 12.7 - Automatic data retention policy
 */
const handler = async () => {
    const logger = new logger_1.Logger({ functionName: 'cleanup' });
    const startTime = Date.now();
    logger.info('Starting cleanup of expired translations');
    const result = {
        scannedCount: 0,
        deletedCount: 0,
        errors: 0,
    };
    const currentTime = Math.floor(Date.now() / 1000);
    try {
        // Scan for items with expired TTL
        let lastEvaluatedKey;
        do {
            const scanCommand = new client_dynamodb_1.ScanCommand({
                TableName: TRANSLATIONS_TABLE,
                FilterExpression: 'attribute_exists(#ttl) AND #ttl < :currentTime',
                ExpressionAttributeNames: {
                    '#ttl': 'TTL',
                },
                ExpressionAttributeValues: (0, util_dynamodb_1.marshall)({
                    ':currentTime': currentTime,
                }),
                ExclusiveStartKey: lastEvaluatedKey,
                Limit: 100, // Process in batches
            });
            const scanResponse = await dynamoDBClient.send(scanCommand);
            if (scanResponse.Items) {
                result.scannedCount += scanResponse.Items.length;
                logger.info('Processing batch of expired translations', {
                    batchSize: scanResponse.Items.length,
                });
                // Delete expired items
                for (const item of scanResponse.Items) {
                    try {
                        const unmarshalled = (0, util_dynamodb_1.unmarshall)(item);
                        const deleteCommand = new client_dynamodb_1.DeleteItemCommand({
                            TableName: TRANSLATIONS_TABLE,
                            Key: (0, util_dynamodb_1.marshall)({
                                PK: unmarshalled.PK,
                                SK: unmarshalled.SK,
                            }),
                        });
                        await dynamoDBClient.send(deleteCommand);
                        result.deletedCount++;
                        logger.info('Deleted expired translation', {
                            PK: unmarshalled.PK,
                            SK: unmarshalled.SK,
                            TTL: unmarshalled.TTL,
                        });
                    }
                    catch (error) {
                        result.errors++;
                        logger.error('Failed to delete expired translation', error instanceof Error ? error : new Error(String(error)), {
                            item: (0, util_dynamodb_1.unmarshall)(item),
                        });
                    }
                }
            }
            lastEvaluatedKey = scanResponse.LastEvaluatedKey;
        } while (lastEvaluatedKey);
        const duration = Date.now() - startTime;
        logger.info('Cleanup completed successfully', {
            ...result,
            durationMs: duration,
        });
        return result;
    }
    catch (error) {
        const duration = Date.now() - startTime;
        // Log critical error with full context (Requirement 11.5)
        logger.error('Cleanup operation failed', error instanceof Error ? error : new Error(String(error)), {
            result,
            durationMs: duration,
        });
        throw error;
    }
};
exports.handler = handler;
