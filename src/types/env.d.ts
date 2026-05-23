/**
 * Environment Variable Type Definitions
 * 
 * This file provides TypeScript type safety for environment variables
 * used in the LingoLocal frontend application.
 */

/// <reference types="vite/client" />

interface ImportMetaEnv {
  // API Configuration
  readonly VITE_API_BASE_URL: string;

  // Cognito Configuration (Optional)
  readonly VITE_COGNITO_USER_POOL_ID?: string;
  readonly VITE_COGNITO_CLIENT_ID?: string;
  readonly VITE_COGNITO_REGION?: string;

  // Feature Flags (Optional)
  readonly VITE_ENABLE_OFFLINE_MODE?: string;
  readonly VITE_ENABLE_PWA?: string;
  readonly VITE_ENABLE_SPEECH_INPUT?: string;

  // Development Configuration (Optional)
  readonly VITE_DEBUG_MODE?: string;
  readonly VITE_MOCK_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
