# Testing Standards

## Testing Philosophy
- Write tests that provide confidence, not just coverage
- Focus on user behavior over implementation details
- Test the contract, not the implementation
- Maintain fast test execution

## Testing Stack

### Frontend Testing
- **Test Runner**: Vitest
- **Component Testing**: React Testing Library
- **Mocking**: Vitest mocks
- **Coverage**: Vitest coverage (c8)

### Backend Testing
- **Unit Tests**: Vitest
- **Integration Tests**: Vitest with AWS SDK mocks
- **E2E Tests**: Playwright (optional)

## Automated Test Generation

### Kiro Hook for Component Tests
A Kiro hook is configured to automatically generate unit test scaffolds when new React components are created.

#### What Gets Generated
- Basic rendering test
- Props validation test
- User interaction test scaffolds
- Accessibility test placeholder

#### Developer Responsibility
- Review and customize generated tests
- Add specific business logic tests
- Implement interaction tests fully
- Add edge case coverage

## Frontend Testing Standards

### Component Test Structure
```tsx
// ComponentName.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
  it('renders correctly with required props', () => {
    render(<ComponentName title="Test" />);
    expect(screen.getByText('Test')).toBeInTheDocument();
  });

  it('handles user interactions', () => {
    const onAction = vi.fn();
    render(<ComponentName title="Test" onAction={onAction} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('displays correct state', () => {
    render(<ComponentName title="Test" isLoading={true} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
```

### Testing TanStack Query Hooks
```tsx
// useTranslation.test.ts
import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTranslation } from './useTranslation';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

describe('useTranslation', () => {
  it('fetches translation successfully', async () => {
    const { result } = renderHook(() => useTranslation('hello', 'es'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeDefined();
  });

  it('handles errors gracefully', async () => {
    // Mock API error
    const { result } = renderHook(() => useTranslation('', 'es'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
```

### Testing Offline Behavior
```tsx
// OfflineComponent.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('Offline behavior', () => {
  it('shows offline banner when network is unavailable', () => {
    // Mock navigator.onLine
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    
    render(<MyComponent />);
    expect(screen.getByText(/offline/i)).toBeInTheDocument();
  });

  it('queues mutations when offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    
    // Test mutation queuing logic
  });
});
```

## Backend Testing Standards

### Service Layer Tests
```typescript
// dynamodb.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBService } from './dynamodb.service';

const dynamoMock = mockClient(DynamoDBClient);

describe('DynamoDBService', () => {
  beforeEach(() => {
    dynamoMock.reset();
  });

  it('puts item successfully', async () => {
    dynamoMock.onAnyCommand().resolves({});
    
    const service = new DynamoDBService(new DynamoDBClient({}));
    await expect(
      service.putItem('test-table', { id: '123', name: 'Test' })
    ).resolves.not.toThrow();
  });

  it('gets item successfully', async () => {
    dynamoMock.onAnyCommand().resolves({
      Item: { id: { S: '123' }, name: { S: 'Test' } },
    });
    
    const service = new DynamoDBService(new DynamoDBClient({}));
    const result = await service.getItem('test-table', { id: '123' });
    
    expect(result).toEqual({ id: '123', name: 'Test' });
  });
});
```

### Bedrock Service Tests
```typescript
// bedrock.service.test.ts
import { describe, it, expect, vi } from 'vitest';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { mockClient } from 'aws-sdk-client-mock';
import { BedrockService } from './bedrock.service';

const bedrockMock = mockClient(BedrockRuntimeClient);

describe('BedrockService', () => {
  it('invokes model successfully', async () => {
    const mockResponse = {
      body: new TextEncoder().encode(JSON.stringify({
        completion: 'Translated text',
      })),
    };
    
    bedrockMock.onAnyCommand().resolves(mockResponse);
    
    const service = new BedrockService(new BedrockRuntimeClient({}));
    const result = await service.invokeModel('Hello', 'anthropic.claude-v2');
    
    expect(result).toBe('Translated text');
  });
});
```

### Lambda Handler Tests
```typescript
// translate.handler.test.ts
import { describe, it, expect, vi } from 'vitest';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { handler } from './index';

describe('Translation Lambda Handler', () => {
  it('handles valid translation request', async () => {
    const event: Partial<APIGatewayProxyEvent> = {
      body: JSON.stringify({
        text: 'Hello',
        targetLanguage: 'es',
      }),
    };

    const result = await handler(event as APIGatewayProxyEvent);
    
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body);
    expect(body).toHaveProperty('translatedText');
  });

  it('handles missing parameters', async () => {
    const event: Partial<APIGatewayProxyEvent> = {
      body: JSON.stringify({}),
    };

    const result = await handler(event as APIGatewayProxyEvent);
    expect(result.statusCode).toBe(400);
  });
});
```

## Test Organization

### Directory Structure
```
src/
├── components/
│   ├── TranslationCard.tsx
│   └── TranslationCard.test.tsx
├── hooks/
│   ├── useTranslation.ts
│   └── useTranslation.test.ts
├── services/
│   ├── translation.service.ts
│   └── translation.service.test.ts
└── __tests__/
    ├── integration/
    └── e2e/
```

## Coverage Requirements

### Minimum Coverage Targets
- **Statements**: 80%
- **Branches**: 75%
- **Functions**: 80%
- **Lines**: 80%

### Critical Paths (100% Coverage Required)
- Authentication flows
- Payment/transaction logic (if applicable)
- Data persistence operations
- Error handling paths

## Testing Best Practices

### DO
- Test user-facing behavior
- Use semantic queries (getByRole, getByLabelText)
- Test accessibility
- Mock external dependencies (AWS services)
- Keep tests isolated and independent
- Use descriptive test names

### DON'T
- Test implementation details
- Use snapshot tests excessively
- Create brittle tests tied to DOM structure
- Skip error case testing
- Leave tests commented out
- Test third-party libraries

## Accessibility Testing

### Basic A11y Checks
```tsx
import { axe, toHaveNoViolations } from 'jest-axe';
expect.extend(toHaveNoViolations);

it('has no accessibility violations', async () => {
  const { container } = render(<MyComponent />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

## Performance Testing

### Component Performance
```tsx
import { renderHook } from '@testing-library/react';

it('renders efficiently with large datasets', () => {
  const largeData = Array.from({ length: 1000 }, (_, i) => ({ id: i }));
  
  const start = performance.now();
  render(<DataList items={largeData} />);
  const end = performance.now();
  
  expect(end - start).toBeLessThan(100); // Should render in <100ms
});
```

## Continuous Integration

### Pre-commit Hooks
- Run linting
- Run unit tests
- Check formatting

### CI Pipeline
- Run full test suite
- Generate coverage report
- Run accessibility tests
- Performance benchmarks

## Test Maintenance

### Regular Reviews
- Remove obsolete tests
- Update tests when requirements change
- Refactor duplicated test code
- Keep test dependencies updated

### Test Debugging
- Use `it.only()` to isolate failing tests
- Use `screen.debug()` to inspect rendered output
- Check test logs for async timing issues
