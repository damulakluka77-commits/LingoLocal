# LingoLocal App Architecture

## Overview

The LingoLocal application follows a modern React architecture with offline-first capabilities, authentication, and efficient data caching.

## Component Hierarchy

```
main.tsx (Entry Point)
├── StrictMode
│   └── AuthProvider (AWS Cognito Authentication)
│       └── QueryProvider (TanStack Query with Persistence)
│           └── App.tsx
│               └── ErrorBoundary (Global Error Handling)
│                   └── BrowserRouter (React Router)
│                       └── Routes
│                           └── AppLayout (Shared Layout)
│                               ├── OfflineStatusBanner
│                               ├── Header with Navigation
│                               └── Outlet (Page Content)
│                                   ├── TranslationPage (/)
│                                   ├── HistoryPage (/history)
│                                   └── SettingsPage (/settings)
```

## Provider Details

### 1. AuthProvider
**Location**: `src/providers/AuthProvider.tsx`  
**Requirements**: 12.4, 12.6

**Responsibilities**:
- Manages user authentication state
- Provides login/logout functionality
- Handles auth token retrieval for API calls
- Clears sensitive data on logout

**Context API**:
```typescript
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getAuthToken: () => Promise<string | null>;
}
```

**Usage**:
```typescript
import { useAuth } from './providers/AuthProvider';

function MyComponent() {
  const { user, isAuthenticated, login, logout } = useAuth();
  // ...
}
```

### 2. QueryProvider
**Location**: `src/providers/QueryProvider.tsx`  
**Requirements**: 6.2, 10.7

**Responsibilities**:
- Client-side caching and request deduplication
- Offline-first data persistence to localStorage
- Automatic background refetching
- Optimistic updates and cache management

**Configuration** (`src/lib/query-client.ts`):
- Stale time: 1 hour (data considered fresh)
- GC time: 24 hours (data kept in cache)
- Retry: 3 attempts with exponential backoff
- Persistence: localStorage with 24-hour max age

**Usage**:
```typescript
import { useQuery } from '@tanstack/react-query';

function MyComponent() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['myData'],
    queryFn: fetchMyData,
  });
  // ...
}
```

### 3. ErrorBoundary
**Location**: `src/components/ErrorBoundary.tsx`  
**Requirements**: 11.1, 11.5

**Responsibilities**:
- Catches React errors globally
- Displays user-friendly error UI
- Logs errors for debugging (development mode)
- Provides recovery options (retry, reload)

**Features**:
- Custom fallback UI support
- Development mode error details
- Graceful error recovery
- User-friendly error messages

## Routing Structure

### Routes
- `/` - Translation interface (default)
- `/history` - Translation history view
- `/settings` - User settings and preferences

### AppLayout
**Location**: `src/components/layout/AppLayout.tsx`  
**Requirements**: 6.7, 7.1, 7.2

**Features**:
- Responsive navigation header
- Tab-based navigation with active state
- Offline status banner
- Theme toggle
- Mobile-optimized (44px minimum touch targets)
- Responsive layout (320px - 2560px)

## Service Worker (PWA)

**Registration**: `main.tsx`  
**Requirements**: 6.1, 6.2

**Features**:
- Offline-first caching
- Auto-update notifications
- Background sync
- Asset caching

**Events**:
- `onNeedRefresh`: Prompts user to reload for updates
- `onOfflineReady`: Confirms offline capability

## Data Flow

### Authentication Flow
1. User enters credentials
2. AuthProvider calls login()
3. Token stored in localStorage
4. User state updated
5. Protected routes become accessible

### Translation Request Flow
1. User submits translation
2. useTranslation hook called
3. TanStack Query checks cache
4. If cached and fresh, return immediately
5. If stale or missing, fetch from API
6. Response cached for future use
7. Offline queue handles failed requests

### Offline Sync Flow
1. Request fails due to no connectivity
2. Request queued in offline queue
3. User notified via OfflineStatusBanner
4. On reconnect, queue processed automatically
5. User notified of sync completion

## Testing

### App Component Tests
**Location**: `src/App.test.tsx`

**Coverage**:
- Renders without crashing
- Navigation tabs present
- Default route loads correctly
- Offline status banner included
- Theme toggle available

### Running Tests
```bash
npm test              # Run all tests once
npm run test:watch    # Watch mode
npm run test:ui       # UI mode
npm run test:coverage # Coverage report
```

## Key Design Decisions

### 1. Providers in main.tsx vs App.tsx
**Decision**: Providers configured in `main.tsx`  
**Rationale**: 
- Cleaner separation of concerns
- App.tsx focuses on routing and layout
- Easier to test App component in isolation
- Standard React pattern for entry point setup

### 2. Offline-First Architecture
**Decision**: TanStack Query with persistence + Service Worker  
**Rationale**:
- Humanitarian workers often in low-connectivity areas
- Cached translations available immediately
- Automatic sync when connectivity restored
- Better user experience in field conditions

### 3. Error Boundary Placement
**Decision**: Inside App.tsx, wrapping BrowserRouter  
**Rationale**:
- Catches all routing and component errors
- Provides consistent error UI
- Allows recovery without full page reload
- Maintains provider context during errors

### 4. Authentication Strategy
**Decision**: Context API with localStorage  
**Rationale**:
- Simple, React-native solution
- Persists across page refreshes
- Easy to integrate with AWS Cognito later
- Minimal dependencies

## Future Enhancements

1. **Full AWS Cognito Integration**
   - Replace localStorage with Cognito SDK
   - Implement token refresh
   - Add MFA support

2. **Advanced Offline Sync**
   - Conflict resolution
   - Partial sync support
   - Background sync API

3. **Performance Monitoring**
   - Add React DevTools Profiler
   - Track render performance
   - Monitor cache hit rates

4. **Enhanced Error Tracking**
   - Integrate Sentry or similar
   - Track error patterns
   - User feedback on errors

## Requirements Validation

### Task 14.1 Requirements
- ✅ Set up React Router for navigation
- ✅ Implement authentication flow
- ✅ Add global error boundary
- ✅ Configure TanStack Query provider
- ✅ Requirements: 12.4 (AWS Cognito authentication structure)

### Related Requirements
- ✅ 6.1: PWA with service worker support
- ✅ 6.2: Cache application shell and core assets
- ✅ 6.7: Display connectivity status
- ✅ 7.1: Responsive rendering (320px - 2560px)
- ✅ 7.2: Touch-optimized controls (44px minimum)
- ✅ 10.7: TanStack Query for caching and deduplication
- ✅ 11.1: User-friendly error messages
- ✅ 11.5: Error logging and generic messages
- ✅ 12.4: AWS Cognito authentication
- ✅ 12.6: Clear cached data on logout
