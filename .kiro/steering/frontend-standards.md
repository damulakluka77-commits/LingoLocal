# Frontend Development Standards

## UI Component Guidelines

### Component Library
- **REQUIRED**: All UI components MUST use Shadcn UI components
- **Icons**: Use Lucide React exclusively for all icons
- **Styling**: Tailwind CSS for all custom styling

### Component Structure
```
src/
├── components/
│   ├── ui/           # Shadcn UI components
│   ├── features/     # Feature-specific components
│   └── shared/       # Shared/common components
```

### Shadcn UI Usage
- Install components using: `npx shadcn-ui@latest add [component-name]`
- Customize components through `components.json` configuration
- Maintain consistent theming via Tailwind config

### Icon Standards
```tsx
// CORRECT: Use Lucide React
import { MessageSquare, Globe, Users } from 'lucide-react';

function MyComponent() {
  return <MessageSquare className="h-4 w-4" />;
}

// INCORRECT: Don't use other icon libraries
// import { FaIcon } from 'react-icons/fa';
```

## State Management

### TanStack Query (React Query)
- **Primary state management**: Use TanStack Query for all server state
- **Persistence**: Enable query persistence for offline-first support
- **Cache configuration**: Configure appropriate stale times and cache times

### Setup Requirements
```tsx
// Required: Configure persistence
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 60 * 24, // 24 hours
    },
  },
});

const persister = createSyncStoragePersister({
  storage: window.localStorage,
});
```

### Query Organization
```
src/
├── hooks/
│   ├── queries/      # React Query hooks
│   │   ├── useTranslations.ts
│   │   ├── useCulturalContext.ts
│   │   └── useUserProfile.ts
│   └── mutations/    # Mutation hooks
│       ├── useCreateTranslation.ts
│       └── useUpdateProfile.ts
```

## Component Development Rules

### File Naming
- Components: PascalCase (e.g., `TranslationCard.tsx`)
- Hooks: camelCase with 'use' prefix (e.g., `useTranslation.ts`)
- Utils: camelCase (e.g., `formatDate.ts`)

### Component Template
```tsx
import { FC } from 'react';
import { Button } from '@/components/ui/button';
import { MessageSquare } from 'lucide-react';

interface MyComponentProps {
  title: string;
  onAction?: () => void;
}

export const MyComponent: FC<MyComponentProps> = ({ title, onAction }) => {
  return (
    <div className="flex items-center gap-2">
      <MessageSquare className="h-4 w-4" />
      <span>{title}</span>
      {onAction && (
        <Button onClick={onAction} variant="default">
          Action
        </Button>
      )}
    </div>
  );
};
```

## Offline-First Principles

### Data Persistence
- All critical data MUST be cached locally
- Use TanStack Query persistence for API responses
- Implement optimistic updates for mutations
- Queue failed mutations for retry when online

### Network Detection
```tsx
// Implement network status detection
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

function MyComponent() {
  const isOnline = useOnlineStatus();
  
  return (
    <div>
      {!isOnline && (
        <Banner variant="warning">
          You are offline. Changes will sync when connection is restored.
        </Banner>
      )}
    </div>
  );
}
```

## Testing Requirements

### Unit Tests
- Every new React component MUST have accompanying unit tests
- Tests should be co-located: `ComponentName.test.tsx`
- Use Vitest and React Testing Library
- Kiro hooks will automatically generate initial test scaffolds

### Test Coverage Requirements
- Component rendering
- User interactions
- Edge cases and error states
- Accessibility checks

## Accessibility Standards

### ARIA Requirements
- All interactive elements MUST have appropriate ARIA labels
- Maintain proper heading hierarchy
- Ensure keyboard navigation works for all features
- Test with screen readers

### Shadcn UI Accessibility
- Shadcn components come with built-in accessibility
- Always preserve ARIA attributes when customizing
- Test focus management in modals and dialogs
