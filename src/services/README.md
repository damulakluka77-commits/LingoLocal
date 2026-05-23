# API Client Service

The API Client Service provides a robust interface for communicating with the LingoLocal backend API.

## Features

- **Translation API**: Translate text between languages with cultural analysis
- **History API**: Retrieve and search translation history
- **Deletion API**: Remove translations from history
- **Auth Token Interceptors**: Automatically add authentication tokens to requests
- **Error Handling**: Comprehensive error classification and user-friendly messages
- **Retry Logic**: Automatic retry with exponential backoff for recoverable errors
- **Request Timeout**: Configurable timeout for all requests
- **Type Safety**: Full TypeScript support with detailed type definitions

## Usage

### Basic Setup

```typescript
import { createApiClient } from './services/api-client.service';

// Create a client instance with custom configuration
const apiClient = createApiClient({
  baseUrl: 'https://api.example.com',
  timeout: 30000, // 30 seconds
  maxRetries: 3,
  retryDelay: 1000, // 1 second base delay
  getAuthToken: async () => {
    // Return the current user's auth token
    return localStorage.getItem('authToken');
  },
});
```

### Environment Variables

Set the API base URL in your `.env` file:

```
VITE_API_BASE_URL=https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com
```

### Translation

```typescript
import { apiClient } from './services/api-client.service';

try {
  const result = await apiClient.translateText({
    text: 'Hello world',
    sourceLanguage: 'en',
    targetLanguage: 'es',
    userId: 'user-123', // optional
  });

  console.log('Translation:', result.translation.translatedText);
  console.log('Cultural Cards:', result.culturalCards);
  console.log('Sensitivity Alerts:', result.sensitivityAlerts);
} catch (error) {
  if (error instanceof ValidationError) {
    console.error('Invalid input:', error.message);
  } else if (error instanceof NetworkError) {
    console.error('Network issue:', error.message);
  } else if (error instanceof RateLimitError) {
    console.error('Rate limited:', error.message);
  }
}
```

### Translation History

```typescript
// Get recent translations
const history = await apiClient.getTranslationHistory({
  limit: 50,
  searchQuery: 'hello',
  languageFilter: {
    source: 'en',
    target: 'es',
  },
});

console.log('Translations:', history.translations);
console.log('Total count:', history.count);

// Pagination
if (history.lastEvaluatedKey) {
  const nextPage = await apiClient.getTranslationHistory({
    limit: 50,
    lastEvaluatedKey: history.lastEvaluatedKey,
  });
}
```

### Delete Translation

```typescript
await apiClient.deleteTranslation('translation-id-123');
```

### Health Check

```typescript
const isHealthy = await apiClient.healthCheck();
if (!isHealthy) {
  console.warn('API is not responding');
}
```

## Error Types

The API client throws specific error types for different scenarios:

- **ValidationError**: Invalid input (400) - Not retryable
- **AuthenticationError**: Authentication failed (401) - Not retryable
- **RateLimitError**: Too many requests (429) - Retryable
- **NetworkError**: Network or server errors (500+) - Retryable

## Retry Behavior

The client automatically retries failed requests with exponential backoff:

- **Retryable errors**: Network errors, rate limits, server errors
- **Non-retryable errors**: Validation errors, authentication errors
- **Max retries**: Configurable (default: 3)
- **Backoff strategy**: Exponential with jitter to prevent thundering herd

## Auth Token Integration

The client supports automatic auth token injection:

```typescript
const apiClient = createApiClient({
  baseUrl: 'https://api.example.com',
  getAuthToken: async () => {
    // Integrate with your auth provider (Cognito, Auth0, etc.)
    const session = await Auth.currentSession();
    return session.getIdToken().getJwtToken();
  },
});
```

## Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate coverage report:

```bash
npm run test:coverage
```

## Requirements Validation

This implementation satisfies the following requirements:

- **Requirement 2.1**: Translation request processing with validation
- **Requirement 8.3**: Translation history retrieval with search and filters
- **Requirement 8.7**: Translation deletion from history
- **Requirement 11.7**: Automatic retry with exponential backoff for recoverable errors

## Type Definitions

All request and response types are exported from the service:

```typescript
import type {
  TranslationRequest,
  TranslationResponse,
  Translation,
  CulturalContextCard,
  SensitivityAlert,
  HistoryRequest,
  HistoryResponse,
  ApiError,
} from './services/api-client.service';
```
