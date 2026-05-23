/**
 * Configuration Utility
 * 
 * Provides type-safe access to environment variables with validation
 * and default values for the LingoLocal application.
 */

interface AppConfig {
  // API Configuration
  apiBaseUrl: string;

  // Cognito Configuration
  cognito: {
    userPoolId?: string;
    clientId?: string;
    region: string;
  };

  // Feature Flags
  features: {
    offlineMode: boolean;
    pwa: boolean;
    speechInput: boolean;
  };

  // Development Configuration
  dev: {
    debugMode: boolean;
    mockApi: boolean;
  };
}

/**
 * Parse boolean environment variable
 */
function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === 'true';
}

/**
 * Validate required environment variables
 */
function validateConfig(): void {
  const required = ['VITE_API_BASE_URL'];
  const missing = required.filter(key => !import.meta.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please check your .env file and ensure all required variables are set.'
    );
  }
}

/**
 * Load and validate application configuration
 */
function loadConfig(): AppConfig {
  // Validate required variables
  validateConfig();

  return {
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL,

    cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
      clientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
      region: import.meta.env.VITE_COGNITO_REGION || 'us-east-1',
    },

    features: {
      offlineMode: parseBoolean(import.meta.env.VITE_ENABLE_OFFLINE_MODE, true),
      pwa: parseBoolean(import.meta.env.VITE_ENABLE_PWA, true),
      speechInput: parseBoolean(import.meta.env.VITE_ENABLE_SPEECH_INPUT, true),
    },

    dev: {
      debugMode: parseBoolean(import.meta.env.VITE_DEBUG_MODE, false),
      mockApi: parseBoolean(import.meta.env.VITE_MOCK_API, false),
    },
  };
}

/**
 * Application configuration singleton
 */
export const config = loadConfig();

/**
 * Check if running in development mode
 */
export const isDevelopment = import.meta.env.DEV;

/**
 * Check if running in production mode
 */
export const isProduction = import.meta.env.PROD;
