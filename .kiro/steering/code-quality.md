# Code Quality Standards

## Code Style

### TypeScript Configuration
- **Strict mode**: Enabled
- **No implicit any**: Enforced
- **Strict null checks**: Enabled
- **ES Module**: Use ESM imports/exports

### Linting
- **ESLint**: Configured with React and TypeScript rules
- **Prettier**: For consistent formatting
- **Import order**: Enforce consistent import ordering

### Naming Conventions
- **Components**: PascalCase (e.g., `TranslationCard`)
- **Files**: Match component name (e.g., `TranslationCard.tsx`)
- **Hooks**: camelCase with 'use' prefix (e.g., `useTranslation`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `API_BASE_URL`)
- **Interfaces/Types**: PascalCase with descriptive names (e.g., `TranslationRequest`)

## File Organization

### Import Order
```typescript
// 1. External dependencies
import { FC, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

// 2. Internal absolute imports
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/queries/useTranslation';

// 3. Relative imports
import { TranslationCard } from './TranslationCard';
import { formatDate } from '../utils/date';

// 4. Types
import type { Translation } from '@/types';

// 5. Styles (if any)
import './styles.css';
```

### Component File Structure
```typescript
// 1. Imports
import { FC } from 'react';
import { Button } from '@/components/ui/button';

// 2. Types/Interfaces
interface MyComponentProps {
  title: string;
  onAction?: () => void;
}

// 3. Constants (if needed)
const DEFAULT_TITLE = 'Untitled';

// 4. Component
export const MyComponent: FC<MyComponentProps> = ({ title, onAction }) => {
  // Hooks
  const [state, setState] = useState(false);
  
  // Derived state
  const displayTitle = title || DEFAULT_TITLE;
  
  // Event handlers
  const handleClick = () => {
    setState(true);
    onAction?.();
  };
  
  // Render
  return (
    <div>
      <h2>{displayTitle}</h2>
      <Button onClick={handleClick}>Action</Button>
    </div>
  );
};

// 5. Sub-components (if small and related)
const SubComponent: FC = () => <div>Sub</div>;
```

## TypeScript Best Practices

### Type Definitions
```typescript
// Prefer interfaces for object shapes
interface User {
  id: string;
  name: string;
  email: string;
}

// Use types for unions, intersections, and utilities
type Status = 'idle' | 'loading' | 'success' | 'error';
type UserWithStatus = User & { status: Status };

// Export types that are used across files
export type { User, Status };
```

### Avoid Any
```typescript
// BAD
function processData(data: any) {
  return data.value;
}

// GOOD
interface DataWithValue {
  value: string;
}

function processData(data: DataWithValue) {
  return data.value;
}

// ACCEPTABLE (with proper typing)
function processData(data: unknown) {
  if (isDataWithValue(data)) {
    return data.value;
  }
  throw new Error('Invalid data');
}
```

### Generic Types
```typescript
// Use generics for reusable components
interface ApiResponse<T> {
  data: T;
  status: number;
  message: string;
}

function fetchData<T>(url: string): Promise<ApiResponse<T>> {
  // Implementation
}

// Usage
const response = await fetchData<User>('/api/user');
```

## React Best Practices

### Component Composition
```typescript
// Prefer composition over prop drilling
// BAD
<Parent>
  <Child userId={userId} userName={userName} userEmail={userEmail} />
</Parent>

// GOOD
<Parent>
  <Child user={user} />
</Parent>
```

### Custom Hooks
```typescript
// Extract complex logic into custom hooks
function useTranslationWithCache(text: string, language: string) {
  const { data, isLoading } = useQuery({
    queryKey: ['translation', text, language],
    queryFn: () => translateText(text, language),
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  return { translation: data, isLoading };
}
```

### Memoization
```typescript
// Use useMemo for expensive computations
const sortedItems = useMemo(() => {
  return items.sort((a, b) => a.timestamp - b.timestamp);
}, [items]);

// Use useCallback for event handlers passed to children
const handleSubmit = useCallback((data: FormData) => {
  submitTranslation(data);
}, [submitTranslation]);
```

### Error Boundaries
```typescript
// Implement error boundaries for graceful error handling
import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || <div>Something went wrong</div>;
    }

    return this.props.children;
  }
}
```

## Performance Optimization

### Code Splitting
```typescript
// Lazy load routes and heavy components
import { lazy, Suspense } from 'react';

const TranslationPage = lazy(() => import('./pages/TranslationPage'));

function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <TranslationPage />
    </Suspense>
  );
}
```

### Bundle Size
- Monitor bundle size with `vite-plugin-bundle-analyzer`
- Lazy load heavy dependencies
- Use tree-shaking friendly imports
- Avoid importing entire libraries

### Image Optimization
- Use appropriate image formats (WebP, AVIF)
- Implement lazy loading for images
- Provide responsive images with srcset
- Compress images before deployment

## Security Best Practices

### Input Validation
```typescript
// Always validate and sanitize user input
import { z } from 'zod';

const TranslationSchema = z.object({
  text: z.string().min(1).max(5000),
  targetLanguage: z.string().length(2),
  culturalContext: z.string().optional(),
});

function validateTranslationRequest(data: unknown) {
  return TranslationSchema.parse(data);
}
```

### Environment Variables
```typescript
// Never expose sensitive keys in frontend
// BAD
const API_KEY = 'sk-1234567890abcdef';

// GOOD - Use environment variables
const API_URL = import.meta.env.VITE_API_URL;

// Validate required env vars at startup
if (!import.meta.env.VITE_API_URL) {
  throw new Error('VITE_API_URL is required');
}
```

### XSS Prevention
```typescript
// React escapes by default, but be careful with dangerouslySetInnerHTML
// Sanitize HTML if you must use it
import DOMPurify from 'dompurify';

function SafeHTML({ html }: { html: string }) {
  const sanitized = DOMPurify.sanitize(html);
  return <div dangerouslySetInnerHTML={{ __html: sanitized }} />;
}
```

## Documentation

### Component Documentation
```typescript
/**
 * TranslationCard displays a translation with source and target text.
 * 
 * @param translation - The translation object to display
 * @param onEdit - Optional callback when edit button is clicked
 * @param onDelete - Optional callback when delete button is clicked
 * 
 * @example
 * ```tsx
 * <TranslationCard
 *   translation={myTranslation}
 *   onEdit={handleEdit}
 *   onDelete={handleDelete}
 * />
 * ```
 */
export const TranslationCard: FC<TranslationCardProps> = ({ ... }) => {
  // Implementation
};
```

### Complex Logic Documentation
```typescript
/**
 * Calculates the optimal batch size for DynamoDB operations
 * based on item size and available RCU/WCU.
 * 
 * DynamoDB limits:
 * - Max 25 items per batch
 * - Max 16 MB per batch
 * - Each item consumes RCU/WCU based on size
 */
function calculateBatchSize(items: Item[], availableCapacity: number): number {
  // Implementation
}
```

## Git Commit Standards

### Commit Message Format
```
type(scope): subject

body (optional)

footer (optional)
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

### Examples
```
feat(translation): add cultural context support

Implement cultural context field in translation requests
to provide more accurate translations for humanitarian work.

Closes #123
```

```
fix(offline): resolve sync issue when reconnecting

Fixed bug where queued mutations weren't syncing properly
when network connection was restored.
```

## Code Review Checklist

### Before Submitting PR
- [ ] All tests pass
- [ ] No linting errors
- [ ] Code is formatted with Prettier
- [ ] Types are properly defined
- [ ] Documentation is updated
- [ ] No console.logs or debug code
- [ ] Environment variables are documented

### Reviewer Checklist
- [ ] Code follows project standards
- [ ] Logic is clear and maintainable
- [ ] Edge cases are handled
- [ ] Tests cover new functionality
- [ ] No security vulnerabilities
- [ ] Performance considerations addressed
- [ ] Accessibility requirements met
