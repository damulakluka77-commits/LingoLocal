# Shared Utils Layer - Usage Guide

## Quick Start

The shared utils layer is automatically attached to all LingoLocal Lambda functions. No additional configuration needed!

## Importing the Logger

```typescript
import { createLogger, Logger, LogLevel } from '/opt/nodejs/logger';

export const handler = async (event: any) => {
  const logger = createLogger(event);
  
  logger.info('Lambda invoked');
  // ... your code
};
```

## Logger API

### Creating a Logger

```typescript
// From API Gateway event (recommended)
const logger = createLogger(event);

// Manual creation with context
const logger = new Logger({
  requestId: 'req-123',
  userId: 'user-456',
  customField: 'value',
});
```

### Logging Methods

```typescript
// Info level
logger.info('User logged in', { userId: 'user-123' });

// Warning level
logger.warn('Rate limit approaching', { currentRate: 95 });

// Error level
logger.error('Translation failed', error, { translationId: 'trans-789' });

// Debug level (only in DEBUG mode)
logger.debug('Processing step', { step: 1, data: {...} });
```

### Specialized Logging

```typescript
// Log reasoning steps (for cultural analysis)
logger.logReasoningSteps([
  { step: 'detect', action: 'DETECT_PROVERB', confidence: 0.85 },
  { step: 'retrieve', action: 'RETRIEVE_CONTEXT', confidence: 0.95 },
]);

// Log request lifecycle
logger.logRequestStart('POST', '/translations', requestBody);
// ... process request
logger.logRequestComplete(200, duration);

// Log cold start
logger.logColdStart();
```

### Adding Context

```typescript
const logger = createLogger(event);

// Add context that will be included in all subsequent logs
logger.addContext({
  translationId: 'trans-123',
  languagePair: 'en-es',
});

logger.info('Translation started'); // Will include translationId and languagePair
```

## Log Output Format

All logs are output as structured JSON:

```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "INFO",
  "message": "Translation completed",
  "context": {
    "requestId": "req-123",
    "userId": "user-456",
    "functionName": "lingolocal-translation"
  },
  "metadata": {
    "translationId": "trans-789",
    "duration": 1234
  }
}
```

Error logs include additional fields:

```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "ERROR",
  "message": "Translation failed",
  "context": { ... },
  "error": {
    "message": "Bedrock rate limit exceeded",
    "stack": "Error: Bedrock rate limit exceeded\n    at ...",
    "code": "ThrottlingException"
  },
  "metadata": { ... }
}
```

## Environment Variables

### LOG_LEVEL

Control logging verbosity:

```typescript
// In CDK stack
environment: {
  LOG_LEVEL: 'DEBUG', // DEBUG, INFO, WARN, ERROR
}
```

- `DEBUG`: All logs including debug messages
- `INFO`: Info, warn, and error logs (default)
- `WARN`: Only warnings and errors
- `ERROR`: Only errors

## Best Practices

### 1. Use Structured Metadata

```typescript
// Good - structured metadata
logger.info('Translation completed', {
  translationId: translation.id,
  duration: Date.now() - startTime,
  confidence: translation.confidence,
});

// Bad - unstructured message
logger.info(`Translation ${translation.id} completed in ${duration}ms`);
```

### 2. Log at Appropriate Levels

```typescript
// INFO - Normal operations
logger.info('Translation request received');

// WARN - Potential issues
logger.warn('Translation confidence below threshold', { confidence: 0.6 });

// ERROR - Failures
logger.error('Failed to store translation', error);

// DEBUG - Detailed debugging (development only)
logger.debug('Bedrock request payload', { payload });
```

### 3. Include Context Early

```typescript
export const handler = async (event: any) => {
  const logger = createLogger(event);
  
  // Add context as soon as you have it
  const translationId = generateId();
  logger.addContext({ translationId });
  
  // All subsequent logs will include translationId
  logger.info('Starting translation');
  // ... process
  logger.info('Translation completed');
};
```

### 4. Don't Log Sensitive Data

```typescript
// Bad - logs PII
logger.info('User data', { email: user.email, ssn: user.ssn });

// Good - logs non-sensitive identifiers
logger.info('User data', { userId: user.id });
```

### 5. Use Error Objects

```typescript
try {
  await translateText();
} catch (error) {
  // Good - passes error object
  logger.error('Translation failed', error instanceof Error ? error : new Error(String(error)));
  
  // Bad - loses stack trace
  logger.error('Translation failed: ' + error.message);
}
```

## CloudWatch Integration

Logs are automatically sent to CloudWatch Logs:

- Log group: `/aws/lambda/<function-name>`
- Log stream: `<date>/<version>/<instance-id>`

### Querying Logs

```bash
# Find all errors
aws logs filter-log-events \
  --log-group-name /aws/lambda/lingolocal-translation \
  --filter-pattern '{ $.level = "ERROR" }'

# Find logs for specific request
aws logs filter-log-events \
  --log-group-name /aws/lambda/lingolocal-translation \
  --filter-pattern '{ $.context.requestId = "req-123" }'

# Find slow translations
aws logs filter-log-events \
  --log-group-name /aws/lambda/lingolocal-translation \
  --filter-pattern '{ $.metadata.durationMs > 3000 }'
```

### CloudWatch Insights Queries

```sql
-- Average translation duration
fields @timestamp, metadata.durationMs
| filter message = "Request completed"
| stats avg(metadata.durationMs) as avgDuration by bin(5m)

-- Error rate
fields @timestamp, level
| filter level = "ERROR"
| stats count() as errorCount by bin(1h)

-- Most common errors
fields error.message
| filter level = "ERROR"
| stats count() by error.message
| sort count desc
```

## Troubleshooting

### Issue: Logs not appearing in CloudWatch

**Possible causes:**
1. Lambda execution role missing CloudWatch Logs permissions
2. Log group doesn't exist
3. Logs are being filtered

**Solutions:**
1. Verify IAM role has `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents`
2. Check CloudWatch console for log group
3. Remove any log filters

### Issue: Too many logs / high costs

**Solutions:**
1. Increase LOG_LEVEL to WARN or ERROR
2. Remove debug logs from production code
3. Set CloudWatch Logs retention period (e.g., 7 days)

### Issue: Cannot import logger

**Error**: `Cannot find module '/opt/nodejs/logger'`

**Solutions:**
1. Verify layer is attached to Lambda function in CDK
2. Check layer path is `/opt/nodejs/logger` (not `../shared/logger`)
3. Rebuild and redeploy layer

## Migration from Local Logger

If you have existing code using the local logger:

```typescript
// Before
import { createLogger } from '../shared/logger';

// After
import { createLogger } from '/opt/nodejs/logger';
```

The API is identical, so no other changes needed!

## Performance Impact

The logger is designed for minimal performance impact:

- Synchronous logging (no async overhead)
- JSON serialization only (no formatting)
- Minimal memory allocation
- No external dependencies

**Typical overhead**: <1ms per log statement

## Support

For issues or questions:
1. Check this documentation
2. Review CloudWatch Logs for error messages
3. Check CDK stack outputs for layer ARN
4. Contact the LingoLocal development team
