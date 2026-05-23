"use strict";
/**
 * Lambda Environment Configuration
 *
 * Provides type-safe access to environment variables for Lambda functions.
 * These environment variables are set by the CDK infrastructure stack.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.lambdaEnv = void 0;
exports.getEnv = getEnv;
exports.getRequiredEnv = getRequiredEnv;
exports.getAwsRegion = getAwsRegion;
exports.getTableName = getTableName;
/**
 * Get environment variable with validation
 */
function getEnv(key, required = false) {
    const value = process.env[key];
    if (required && !value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}
/**
 * Get required environment variable (throws if missing)
 */
function getRequiredEnv(key) {
    const value = getEnv(key, true);
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}
/**
 * Get AWS region from environment
 */
function getAwsRegion() {
    return getEnv('AWS_REGION') || 'us-east-1';
}
/**
 * Get DynamoDB table name with validation
 */
function getTableName(tableEnvKey) {
    const tableName = getEnv(tableEnvKey);
    if (!tableName) {
        throw new Error(`Table name not configured: ${tableEnvKey}\n` +
            'This environment variable should be set by the CDK infrastructure stack.');
    }
    return tableName;
}
/**
 * Lambda environment configuration
 */
exports.lambdaEnv = {
    region: getAwsRegion(),
    tables: {
        translations: getEnv('TRANSLATIONS_TABLE'),
        culturalLexicon: getEnv('CULTURAL_LEXICON_TABLE'),
        users: getEnv('USERS_TABLE'),
        feedback: getEnv('FEEDBACK_TABLE'),
        acknowledgments: getEnv('ACKNOWLEDGMENTS_TABLE'),
    },
    lambda: {
        functionName: getEnv('AWS_LAMBDA_FUNCTION_NAME') || 'unknown',
        functionVersion: getEnv('AWS_LAMBDA_FUNCTION_VERSION') || '$LATEST',
        logGroup: getEnv('AWS_LAMBDA_LOG_GROUP_NAME') || 'unknown',
        logStream: getEnv('AWS_LAMBDA_LOG_STREAM_NAME') || 'unknown',
    },
};
