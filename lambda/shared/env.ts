/**
 * Lambda Environment Configuration
 * 
 * Provides type-safe access to environment variables for Lambda functions.
 * These environment variables are set by the CDK infrastructure stack.
 */

export interface LambdaEnv {
  // AWS Configuration
  AWS_REGION: string;

  // DynamoDB Table Names
  TRANSLATIONS_TABLE?: string;
  CULTURAL_LEXICON_TABLE?: string;
  USERS_TABLE?: string;
  FEEDBACK_TABLE?: string;
  ACKNOWLEDGMENTS_TABLE?: string;

  // Lambda Configuration
  AWS_LAMBDA_FUNCTION_NAME: string;
  AWS_LAMBDA_FUNCTION_VERSION: string;
  AWS_LAMBDA_LOG_GROUP_NAME: string;
  AWS_LAMBDA_LOG_STREAM_NAME: string;
}

/**
 * Get environment variable with validation
 */
export function getEnv(key: keyof LambdaEnv, required: boolean = false): string | undefined {
  const value = process.env[key];

  if (required && !value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

/**
 * Get required environment variable (throws if missing)
 */
export function getRequiredEnv(key: keyof LambdaEnv): string {
  const value = getEnv(key, true);
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/**
 * Get AWS region from environment
 */
export function getAwsRegion(): string {
  return getEnv('AWS_REGION') || 'us-east-1';
}

/**
 * Get DynamoDB table name with validation
 */
export function getTableName(tableEnvKey: keyof LambdaEnv): string {
  const tableName = getEnv(tableEnvKey);
  
  if (!tableName) {
    throw new Error(
      `Table name not configured: ${tableEnvKey}\n` +
      'This environment variable should be set by the CDK infrastructure stack.'
    );
  }

  return tableName;
}

/**
 * Lambda environment configuration
 */
export const lambdaEnv = {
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
