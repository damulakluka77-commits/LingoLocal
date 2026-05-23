# Design Document: User Authentication

## Overview

The user authentication system provides secure user registration, sign-in, and session management for LingoLocal using AWS Cognito. This system serves as the foundation for user-specific features including translation history, personalized settings, and data privacy. The design prioritizes security, accessibility, and offline-aware behavior while staying within AWS Free Tier limits.

### Key Design Goals

- Secure authentication using AWS Cognito User Pools
- Seamless integration with existing React/TanStack Query architecture
- Offline-aware session management with graceful degradation
- Accessible authentication UI following WCAG 2.1 AA standards
- Minimal bundle size impact through modular AWS SDK v3 imports
- Zero-cost operation within AWS Free Tier (50,000 MAU limit)

### Architecture Principles

1. **Separation of Concerns**: Authentication logic isolated in dedicated service layer
2. **Progressive Enhancement**: Core functionality works offline after initial authentication
3. **Security First**: HTTPS-only, secure token storage, no password persistence
4. **User Experience**: Clear error messages, loading states, and accessibility support

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │ LandingPage  │    │  SignInForm  │    │  SignUpForm  │  │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘  │
│         │                   │                    │           │
│         └───────────────────┼────────────────────┘           │
│                             │                                │
│                    ┌────────▼────────┐                       │
│                    │  AuthProvider   │                       │
│                    │  (React Context)│                       │
│                    └────────┬────────┘                       │
│                             │                                │
│                    ┌────────▼────────┐                       │
│                    │ CognitoService  │                       │
│                    │  (AWS SDK v3)   │                       │
│                    └────────┬────────┘                       │
│                             │                                │
└─────────────────────────────┼────────────────────────────────┘
                              │ HTTPS
                              │
┌─────────────────────────────▼────────────────────────────────┐
│                      AWS Cognito                              │
├───────────────────────────────────────────────────────────────┤
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐   │
│  │  User Pool   │    │  JWT Tokens  │    │    Email     │   │
│  │   Storage    │    │   Issuance   │    │ Verification │   │
│  └──────────────┘    └──────────────┘    └──────────────┘   │
└───────────────────────────────────────────────────────────────┘
```

### Authentication Flow

#### Sign-Up Flow
```
User → SignUpForm → AuthProvider → CognitoService → AWS Cognito
                                                          │
                                                          ▼
                                                    Email Sent
                                                          │
User ← Email ←────────────────────────────────────────────┘
  │
  │ (clicks verification link)
  │
  ▼
AWS Cognito → Email Verified → User can sign in
```

#### Sign-In Flow
```
User → SignInForm → AuthProvider → CognitoService → AWS Cognito
                                                          │
                                                          ▼
                                                   Validate Credentials
                                                          │
                                                          ▼
                                                   Issue JWT Tokens
                                                   (Access + Refresh)
                                                          │
                                                          ▼
AuthProvider ← CognitoService ←──────────────────────────┘
     │
     ▼
Store tokens in localStorage
     │
     ▼
Redirect to /translation
```

#### Token Refresh Flow
```
Protected Route Access
     │
     ▼
Check Access Token Expiry
     │
     ├─ Valid → Allow Access
     │
     └─ Expired
          │
          ▼
     Use Refresh Token
          │
          ├─ Valid → Get New Access Token → Allow Access
          │
          └─ Invalid → Redirect to Landing Page
```

### Data Flow

1. **Authentication State**: Managed by AuthProvider React Context
2. **Token Storage**: localStorage for persistence across sessions
3. **API Requests**: Access token included in Authorization header
4. **Token Refresh**: Automatic refresh before expiry using refresh token
5. **Logout**: Clear all tokens and redirect to landing page

## Components and Interfaces

### Frontend Components

#### 1. LandingPage Component

**Purpose**: Public-facing page for unauthenticated users

**Location**: `src/pages/LandingPage.tsx`

**Props**: None (route component)

**Key Features**:
- Application branding and value proposition
- Toggle between sign-in and sign-up forms
- Responsive layout using Shadcn UI components
- Accessible navigation with keyboard support

**UI Elements**:
- Hero section with app name and tagline
- Feature highlights (3-4 key benefits)
- Sign-in/Sign-up toggle buttons
- Form container with conditional rendering

#### 2. SignInForm Component

**Purpose**: User authentication form

**Location**: `src/components/auth/SignInForm.tsx`

**Props**:
```typescript
interface SignInFormProps {
  onSuccess?: () => void;
  onSwitchToSignUp?: () => void;
}
```

**Key Features**:
- Email and password input fields
- Form validation with error display
- Loading state during authentication
- "Forgot password" link (future enhancement)
- Accessible form with ARIA labels

**Validation Rules**:
- Email: Valid email format
- Password: Minimum 8 characters

#### 3. SignUpForm Component

**Purpose**: New user registration form

**Location**: `src/components/auth/SignUpForm.tsx`

**Props**:
```typescript
interface SignUpFormProps {
  onSuccess?: () => void;
  onSwitchToSignIn?: () => void;
}
```

**Key Features**:
- Email and password input fields
- Password confirmation field
- Password strength indicator
- Form validation with inline errors
- Terms of service acceptance checkbox
- Accessible form with ARIA labels

**Validation Rules**:
- Email: Valid email format, not already registered
- Password: Minimum 8 characters, uppercase, lowercase, number
- Password confirmation: Must match password

#### 4. AuthProvider Component

**Purpose**: Global authentication state management

**Location**: `src/providers/AuthProvider.tsx`

**Context Interface**:
```typescript
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

interface User {
  id: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
}
```

**Responsibilities**:
- Initialize authentication state on app load
- Provide authentication methods to child components
- Manage token refresh logic
- Handle session persistence
- Integrate with TanStack Query for cache invalidation

#### 5. ProtectedRoute Component

**Purpose**: Route wrapper for authenticated-only pages

**Location**: `src/components/auth/ProtectedRoute.tsx`

**Props**:
```typescript
interface ProtectedRouteProps {
  children: ReactNode;
  redirectTo?: string;
}
```

**Behavior**:
- Check authentication status
- Show loading spinner while checking
- Redirect to landing page if unauthenticated
- Render children if authenticated

### Backend Services

#### 1. CognitoService

**Purpose**: AWS Cognito SDK wrapper for authentication operations

**Location**: `src/services/auth/cognito.service.ts`

**Class Interface**:
```typescript
class CognitoService {
  private client: CognitoIdentityProviderClient;
  private userPoolId: string;
  private clientId: string;

  constructor(config: CognitoConfig);
  
  async signUp(email: string, password: string): Promise<SignUpResult>;
  async confirmSignUp(email: string, code: string): Promise<void>;
  async signIn(email: string, password: string): Promise<AuthTokens>;
  async signOut(accessToken: string): Promise<void>;
  async refreshTokens(refreshToken: string): Promise<AuthTokens>;
  async getUser(accessToken: string): Promise<User>;
  async resendConfirmationCode(email: string): Promise<void>;
}

interface CognitoConfig {
  region: string;
  userPoolId: string;
  clientId: string;
}

interface SignUpResult {
  userSub: string;
  codeDeliveryDetails: {
    destination: string;
    deliveryMedium: string;
  };
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresIn: number;
}
```

**AWS SDK v3 Commands Used**:
- `SignUpCommand`: Register new user
- `ConfirmSignUpCommand`: Verify email with code
- `InitiateAuthCommand`: Authenticate user
- `GlobalSignOutCommand`: Invalidate all tokens
- `GetUserCommand`: Retrieve user attributes
- `ResendConfirmationCodeCommand`: Resend verification email

**Error Handling**:
- Map Cognito error codes to user-friendly messages
- Handle network errors gracefully
- Log errors for debugging without exposing sensitive data

#### 2. TokenManager

**Purpose**: Secure token storage and refresh management

**Location**: `src/services/auth/token-manager.service.ts`

**Class Interface**:
```typescript
class TokenManager {
  private static readonly ACCESS_TOKEN_KEY = 'lingolocal_access_token';
  private static readonly REFRESH_TOKEN_KEY = 'lingolocal_refresh_token';
  private static readonly ID_TOKEN_KEY = 'lingolocal_id_token';
  private static readonly TOKEN_EXPIRY_KEY = 'lingolocal_token_expiry';

  static setTokens(tokens: AuthTokens): void;
  static getAccessToken(): string | null;
  static getRefreshToken(): string | null;
  static getIdToken(): string | null;
  static isAccessTokenExpired(): boolean;
  static clearTokens(): void;
  static scheduleTokenRefresh(callback: () => Promise<void>): void;
}
```

**Security Considerations**:
- Store tokens in localStorage (acceptable for SPAs with HTTPS)
- Never store passwords
- Clear tokens on logout
- Implement token expiry checking
- Schedule automatic refresh before expiry

### API Integration

#### Protected API Requests

**Request Interceptor**:
```typescript
// Add to existing API client
async function makeAuthenticatedRequest(url: string, options: RequestInit) {
  const accessToken = await authProvider.getAccessToken();
  
  if (!accessToken) {
    throw new Error('Not authenticated');
  }

  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${accessToken}`,
    },
  });
}
```

**Token Refresh on 401**:
```typescript
async function fetchWithTokenRefresh(url: string, options: RequestInit) {
  let response = await makeAuthenticatedRequest(url, options);
  
  if (response.status === 401) {
    // Token expired, try to refresh
    await authProvider.refreshSession();
    response = await makeAuthenticatedRequest(url, options);
  }
  
  return response;
}
```

## Data Models

### User Model

```typescript
interface User {
  id: string;                    // Cognito user sub
  email: string;                 // User email address
  emailVerified: boolean;        // Email verification status
  createdAt: string;             // ISO 8601 timestamp
  lastLoginAt?: string;          // ISO 8601 timestamp
  preferences?: UserPreferences; // User settings (future)
}

interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  defaultTargetLanguage?: string;
  notificationsEnabled: boolean;
}
```

### Authentication State Model

```typescript
interface AuthState {
  status: 'loading' | 'authenticated' | 'unauthenticated';
  user: User | null;
  error: AuthError | null;
}

interface AuthError {
  code: string;
  message: string;
  field?: string; // For form field-specific errors
}
```

### Token Storage Model

```typescript
interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresAt: number; // Unix timestamp
}
```

### Form Data Models

```typescript
interface SignUpFormData {
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

interface SignInFormData {
  email: string;
  password: string;
  rememberMe?: boolean;
}
```

## Correctness Properties


*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid credentials create authenticated sessions

*For any* valid email and password combination, when a user signs up or signs in, the system should create an authenticated session with valid JWT tokens stored in localStorage.

**Validates: Requirements 1.2, 2.2, 2.6**

### Property 2: Invalid password length is rejected

*For any* password string with length less than 8 characters, the sign-up form should reject the submission and display an appropriate error message.

**Validates: Requirements 1.4**

### Property 3: Unverified users cannot sign in

*For any* user account that has not completed email verification, sign-in attempts should be rejected with an appropriate error message.

**Validates: Requirements 1.6**

### Property 4: Token refresh maintains authentication

*For any* authenticated session with an expired access token and valid refresh token, the system should automatically refresh the access token without requiring re-authentication.

**Validates: Requirements 2.7, 4.5, 5.6**

### Property 5: Logout clears all authentication data

*For any* authenticated user, when logout is triggered, all authentication tokens and user data should be removed from browser storage and memory.

**Validates: Requirements 3.2, 3.4, 12.5**

### Property 6: Unauthenticated users cannot access protected routes

*For any* protected route, when accessed by an unauthenticated user, the system should redirect to the landing page.

**Validates: Requirements 3.5, 5.1**

### Property 7: Valid stored tokens restore sessions

*For any* valid authentication token stored in localStorage, when the application initializes, the system should restore the authenticated session without requiring sign-in.

**Validates: Requirements 4.3**

### Property 8: Authenticated users can access protected routes

*For any* protected route, when accessed by an authenticated user with valid tokens, the system should allow access without redirection.

**Validates: Requirements 5.5**

### Property 9: Authentication state changes notify subscribers

*For any* change in authentication state (sign-in, sign-out, token refresh), all components subscribed to the AuthProvider should be notified and re-render with updated state.

**Validates: Requirements 8.1, 8.5**

### Property 10: Error messages are user-friendly and secure

*For any* authentication error, the system should display a user-friendly error message that does not expose sensitive information such as tokens, passwords, or internal system details.

**Validates: Requirements 9.4, 9.5, 9.6**

### Property 11: Form inputs have accessibility labels

*For any* form input in the authentication UI, the element should have an associated ARIA label or label element for screen reader accessibility.

**Validates: Requirements 10.2**

### Property 12: Interactive elements are keyboard accessible

*For any* interactive element (buttons, links, form inputs) in the authentication UI, the element should be reachable and operable using only keyboard navigation.

**Validates: Requirements 10.3**

### Property 13: Validation errors have ARIA announcements

*For any* form validation error, the error message should be announced to screen readers using ARIA live regions.

**Validates: Requirements 10.4**

### Property 14: Interactive elements have visible focus indicators

*For any* interactive element in the authentication UI, when focused, the element should display a visible focus indicator that meets WCAG 2.1 AA contrast requirements.

**Validates: Requirements 10.5, 10.6**

### Property 15: Offline sessions persist with cached tokens

*For any* authenticated user who goes offline, the session should remain active using cached tokens until those tokens expire.

**Validates: Requirements 11.3**

### Property 16: Passwords are never stored in browser storage

*For any* authentication operation, the system should never write password values to localStorage, sessionStorage, or any other browser storage mechanism.

**Validates: Requirements 12.2**

## Error Handling

### Error Categories

#### 1. Network Errors
- **Cause**: No internet connection, DNS failure, timeout
- **User Message**: "Unable to connect. Please check your internet connection"
- **System Action**: Disable authentication forms, show offline banner
- **Recovery**: Auto-retry when connection restored

#### 2. Cognito Service Errors
- **Cause**: AWS service unavailable, region issues
- **User Message**: "Authentication service temporarily unavailable. Please try again later"
- **System Action**: Log error details, show retry button
- **Recovery**: Manual retry by user

#### 3. Validation Errors
- **Causes**:
  - Invalid email format
  - Password too short
  - Password missing required characters
  - Passwords don't match
- **User Message**: Field-specific inline error messages
- **System Action**: Highlight invalid fields, prevent submission
- **Recovery**: User corrects input

#### 4. Authentication Errors
- **Causes**:
  - Invalid credentials (wrong email/password)
  - User not found
  - User not confirmed (email not verified)
  - Account locked/disabled
- **User Messages**:
  - "Invalid email or password"
  - "Please verify your email before signing in"
  - "Account temporarily locked. Please try again later"
- **System Action**: Clear password field, maintain email
- **Recovery**: User provides correct credentials or verifies email

#### 5. Rate Limiting Errors
- **Cause**: Too many failed attempts
- **User Message**: "Too many attempts. Please try again in a few minutes"
- **System Action**: Disable forms temporarily, show countdown timer
- **Recovery**: Wait for rate limit window to expire

#### 6. Token Errors
- **Causes**:
  - Expired access token
  - Invalid refresh token
  - Token tampering detected
- **User Message**: "Session expired. Please sign in again"
- **System Action**: Clear tokens, redirect to landing page
- **Recovery**: User signs in again

### Error Handling Implementation

```typescript
// Error mapping service
class AuthErrorHandler {
  static mapCognitoError(error: CognitoError): UserFriendlyError {
    const errorMap: Record<string, UserFriendlyError> = {
      'UserNotFoundException': {
        message: 'Invalid email or password',
        field: 'email',
        code: 'INVALID_CREDENTIALS',
      },
      'NotAuthorizedException': {
        message: 'Invalid email or password',
        field: 'password',
        code: 'INVALID_CREDENTIALS',
      },
      'UserNotConfirmedException': {
        message: 'Please verify your email before signing in',
        field: null,
        code: 'EMAIL_NOT_VERIFIED',
      },
      'UsernameExistsException': {
        message: 'Email already registered',
        field: 'email',
        code: 'EMAIL_EXISTS',
      },
      'InvalidPasswordException': {
        message: 'Password must be at least 8 characters with uppercase, lowercase, and numbers',
        field: 'password',
        code: 'INVALID_PASSWORD',
      },
      'TooManyRequestsException': {
        message: 'Too many attempts. Please try again in a few minutes',
        field: null,
        code: 'RATE_LIMITED',
      },
      'NetworkError': {
        message: 'Unable to connect. Please check your internet connection',
        field: null,
        code: 'NETWORK_ERROR',
      },
    };

    return errorMap[error.name] || {
      message: 'An unexpected error occurred. Please try again',
      field: null,
      code: 'UNKNOWN_ERROR',
    };
  }

  static logError(error: Error, context: string): void {
    console.error(`[Auth Error] ${context}:`, {
      name: error.name,
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    });
  }
}

interface UserFriendlyError {
  message: string;
  field: string | null;
  code: string;
}
```

### Error Recovery Strategies

1. **Automatic Retry**: Network errors with exponential backoff
2. **Token Refresh**: Automatic refresh on 401 responses
3. **User Guidance**: Clear instructions for recoverable errors
4. **Graceful Degradation**: Offline mode for authenticated users
5. **Error Logging**: Detailed logs for debugging without exposing to users

## Testing Strategy

### Dual Testing Approach

The authentication system requires both unit tests and property-based tests for comprehensive coverage:

- **Unit Tests**: Verify specific examples, edge cases, and error conditions
- **Property Tests**: Verify universal properties across all inputs

Together, these approaches provide confidence that the system works correctly across all scenarios.

### Unit Testing

#### Component Tests

**LandingPage.test.tsx**:
- Renders with correct branding and tagline
- Displays sign-in and sign-up buttons
- Toggles between sign-in and sign-up forms
- Redirects authenticated users away
- Meets accessibility standards (heading hierarchy, ARIA labels)

**SignInForm.test.tsx**:
- Renders email and password fields
- Validates email format
- Validates password length
- Displays loading state during submission
- Shows error messages for invalid credentials
- Calls onSuccess callback after successful sign-in
- Keyboard navigation works correctly

**SignUpForm.test.tsx**:
- Renders all required fields
- Validates email format
- Validates password complexity
- Validates password confirmation match
- Shows password strength indicator
- Displays inline validation errors
- Calls onSuccess callback after successful sign-up

**AuthProvider.test.tsx**:
- Initializes with loading state
- Restores session from localStorage on mount
- Provides authentication methods to children
- Updates state on sign-in/sign-out
- Handles token refresh automatically
- Clears state on logout

**ProtectedRoute.test.tsx**:
- Shows loading spinner while checking auth
- Redirects unauthenticated users to landing page
- Renders children for authenticated users
- Handles token expiry during navigation

#### Service Tests

**CognitoService.test.ts**:
- signUp creates user in Cognito
- signIn returns valid tokens
- signOut invalidates tokens
- refreshTokens gets new access token
- getUser retrieves user attributes
- Maps Cognito errors to friendly messages
- Handles network errors gracefully

**TokenManager.test.ts**:
- setTokens stores all tokens in localStorage
- getAccessToken retrieves stored token
- isAccessTokenExpired checks expiry correctly
- clearTokens removes all auth data
- scheduleTokenRefresh calls callback before expiry

### Property-Based Testing

Property-based tests use fast-check to generate random inputs and verify properties hold across all cases.

**Configuration**: Minimum 100 iterations per test

#### Property Test 1: Valid credentials create authenticated sessions

```typescript
// Feature: user-authentication, Property 1: Valid credentials create authenticated sessions
it('creates authenticated session for any valid credentials', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.emailAddress(),
      fc.string({ minLength: 8, maxLength: 128 }),
      async (email, password) => {
        // Ensure password meets complexity requirements
        const validPassword = ensurePasswordComplexity(password);
        
        // Sign up
        await authProvider.signUp(email, validPassword);
        
        // Verify tokens are stored
        const accessToken = TokenManager.getAccessToken();
        const refreshToken = TokenManager.getRefreshToken();
        
        expect(accessToken).toBeTruthy();
        expect(refreshToken).toBeTruthy();
        expect(authProvider.isAuthenticated).toBe(true);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### Property Test 2: Invalid password length is rejected

```typescript
// Feature: user-authentication, Property 2: Invalid password length is rejected
it('rejects any password shorter than 8 characters', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.emailAddress(),
      fc.string({ maxLength: 7 }),
      async (email, shortPassword) => {
        await expect(
          authProvider.signUp(email, shortPassword)
        ).rejects.toThrow(/password must be at least 8 characters/i);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### Property Test 3: Token refresh maintains authentication

```typescript
// Feature: user-authentication, Property 4: Token refresh maintains authentication
it('refreshes expired tokens for any authenticated session', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.emailAddress(),
      fc.string({ minLength: 8 }),
      async (email, password) => {
        const validPassword = ensurePasswordComplexity(password);
        
        // Sign in
        await authProvider.signIn(email, validPassword);
        
        // Simulate token expiry
        simulateTokenExpiry();
        
        // Trigger refresh
        await authProvider.refreshSession();
        
        // Verify new token is valid
        const newToken = TokenManager.getAccessToken();
        expect(newToken).toBeTruthy();
        expect(authProvider.isAuthenticated).toBe(true);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### Property Test 4: Logout clears all authentication data

```typescript
// Feature: user-authentication, Property 5: Logout clears all authentication data
it('clears all auth data for any authenticated user', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.emailAddress(),
      fc.string({ minLength: 8 }),
      async (email, password) => {
        const validPassword = ensurePasswordComplexity(password);
        
        // Sign in
        await authProvider.signIn(email, validPassword);
        
        // Logout
        await authProvider.signOut();
        
        // Verify all data cleared
        expect(TokenManager.getAccessToken()).toBeNull();
        expect(TokenManager.getRefreshToken()).toBeNull();
        expect(TokenManager.getIdToken()).toBeNull();
        expect(authProvider.user).toBeNull();
        expect(authProvider.isAuthenticated).toBe(false);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### Property Test 5: Error messages never expose sensitive data

```typescript
// Feature: user-authentication, Property 10: Error messages are user-friendly and secure
it('never exposes sensitive data in any error message', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.oneof(
        fc.constant('NetworkError'),
        fc.constant('NotAuthorizedException'),
        fc.constant('UserNotFoundException')
      ),
      (errorType) => {
        const error = new Error(errorType);
        error.name = errorType;
        
        const userError = AuthErrorHandler.mapCognitoError(error);
        
        // Verify no sensitive keywords in message
        const sensitivePatterns = [
          /token/i,
          /password/i,
          /secret/i,
          /key/i,
          /credential/i,
        ];
        
        sensitivePatterns.forEach(pattern => {
          expect(userError.message).not.toMatch(pattern);
        });
      }
    ),
    { numRuns: 100 }
  );
});
```

#### Property Test 6: Passwords never stored in browser storage

```typescript
// Feature: user-authentication, Property 16: Passwords are never stored in browser storage
it('never stores password in any browser storage', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.emailAddress(),
      fc.string({ minLength: 8, maxLength: 128 }),
      async (email, password) => {
        const validPassword = ensurePasswordComplexity(password);
        
        // Attempt sign up
        try {
          await authProvider.signUp(email, validPassword);
        } catch {
          // Ignore errors, we're testing storage
        }
        
        // Check localStorage
        const localStorageKeys = Object.keys(localStorage);
        localStorageKeys.forEach(key => {
          const value = localStorage.getItem(key);
          expect(value).not.toContain(password);
        });
        
        // Check sessionStorage
        const sessionStorageKeys = Object.keys(sessionStorage);
        sessionStorageKeys.forEach(key => {
          const value = sessionStorage.getItem(key);
          expect(value).not.toContain(password);
        });
      }
    ),
    { numRuns: 100 }
  );
});
```

### Integration Testing

#### End-to-End Authentication Flow
- Complete sign-up flow with email verification
- Sign-in with verified account
- Access protected routes
- Token refresh during active session
- Logout and verify session cleared

#### Offline Behavior Testing
- Sign in while online
- Go offline
- Verify session persists
- Attempt to access protected routes offline
- Go back online and verify sync

### Accessibility Testing

Use jest-axe for automated accessibility checks:

```typescript
import { axe, toHaveNoViolations } from 'jest-axe';
expect.extend(toHaveNoViolations);

it('has no accessibility violations', async () => {
  const { container } = render(<LandingPage />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### Test Coverage Requirements

- **Statements**: 80% minimum
- **Branches**: 75% minimum
- **Functions**: 80% minimum
- **Critical paths**: 100% (authentication flows, token management, error handling)

### Mocking Strategy

**AWS Cognito SDK**:
```typescript
import { mockClient } from 'aws-sdk-client-mock';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';

const cognitoMock = mockClient(CognitoIdentityProviderClient);

beforeEach(() => {
  cognitoMock.reset();
});

it('handles sign up', async () => {
  cognitoMock.on(SignUpCommand).resolves({
    UserSub: 'user-123',
    CodeDeliveryDetails: {
      Destination: 'test@example.com',
      DeliveryMedium: 'EMAIL',
    },
  });
  
  // Test sign up flow
});
```

**TanStack Query**:
```typescript
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};
```



## Implementation Details

### AWS Cognito Configuration

The Cognito User Pool is already configured in the CDK infrastructure (`infrastructure/lib/lingolocal-stack.ts`):

```typescript
// Existing configuration
const userPool = new cognito.UserPool(this, 'UserPool', {
  userPoolName: 'lingolocal-users',
  selfSignUpEnabled: true,
  signInAliases: { email: true },
  autoVerify: { email: true },
  passwordPolicy: {
    minLength: 8,
    requireLowercase: true,
    requireUppercase: true,
    requireDigits: true,
    requireSymbols: true,
  },
  accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
  removalPolicy: cdk.RemovalPolicy.DESTROY,
});

// User pool client for web application
userPool.addClient('WebClient', {
  authFlows: {
    userPassword: true,
    userSrp: true,
  },
  oAuth: {
    flows: { authorizationCodeGrant: true },
    scopes: [
      cognito.OAuthScope.OPENID,
      cognito.OAuthScope.EMAIL,
      cognito.OAuthScope.PROFILE
    ],
  },
});
```

### Frontend Implementation

#### 1. Install AWS SDK Dependencies

```bash
npm install @aws-sdk/client-cognito-identity-provider
```

#### 2. Environment Variables

Add to `.env`:
```env
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=<from CDK output>
VITE_COGNITO_CLIENT_ID=<from CDK output>
```

#### 3. CognitoService Implementation

**File**: `src/services/auth/cognito.service.ts`

```typescript
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  GlobalSignOutCommand,
  GetUserCommand,
  ResendConfirmationCodeCommand,
  AuthFlowType,
} from '@aws-sdk/client-cognito-identity-provider';

export interface CognitoConfig {
  region: string;
  userPoolId: string;
  clientId: string;
}

export interface SignUpResult {
  userSub: string;
  codeDeliveryDetails: {
    destination: string;
    deliveryMedium: string;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresIn: number;
}

export interface CognitoUser {
  id: string;
  email: string;
  emailVerified: boolean;
}

export class CognitoService {
  private client: CognitoIdentityProviderClient;
  private userPoolId: string;
  private clientId: string;

  constructor(config: CognitoConfig) {
    this.client = new CognitoIdentityProviderClient({
      region: config.region,
    });
    this.userPoolId = config.userPoolId;
    this.clientId = config.clientId;
  }

  async signUp(email: string, password: string): Promise<SignUpResult> {
    try {
      const command = new SignUpCommand({
        ClientId: this.clientId,
        Username: email,
        Password: password,
        UserAttributes: [
          {
            Name: 'email',
            Value: email,
          },
        ],
      });

      const response = await this.client.send(command);

      return {
        userSub: response.UserSub!,
        codeDeliveryDetails: {
          destination: response.CodeDeliveryDetails?.Destination || '',
          deliveryMedium: response.CodeDeliveryDetails?.DeliveryMedium || '',
        },
      };
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  }

  async confirmSignUp(email: string, code: string): Promise<void> {
    try {
      const command = new ConfirmSignUpCommand({
        ClientId: this.clientId,
        Username: email,
        ConfirmationCode: code,
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Confirm sign up error:', error);
      throw error;
    }
  }

  async signIn(email: string, password: string): Promise<AuthTokens> {
    try {
      const command = new InitiateAuthCommand({
        AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
        ClientId: this.clientId,
        AuthParameters: {
          USERNAME: email,
          PASSWORD: password,
        },
      });

      const response = await this.client.send(command);

      if (!response.AuthenticationResult) {
        throw new Error('Authentication failed');
      }

      return {
        accessToken: response.AuthenticationResult.AccessToken!,
        refreshToken: response.AuthenticationResult.RefreshToken!,
        idToken: response.AuthenticationResult.IdToken!,
        expiresIn: response.AuthenticationResult.ExpiresIn!,
      };
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  }

  async signOut(accessToken: string): Promise<void> {
    try {
      const command = new GlobalSignOutCommand({
        AccessToken: accessToken,
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokens> {
    try {
      const command = new InitiateAuthCommand({
        AuthFlow: AuthFlowType.REFRESH_TOKEN_AUTH,
        ClientId: this.clientId,
        AuthParameters: {
          REFRESH_TOKEN: refreshToken,
        },
      });

      const response = await this.client.send(command);

      if (!response.AuthenticationResult) {
        throw new Error('Token refresh failed');
      }

      return {
        accessToken: response.AuthenticationResult.AccessToken!,
        refreshToken: refreshToken, // Refresh token doesn't change
        idToken: response.AuthenticationResult.IdToken!,
        expiresIn: response.AuthenticationResult.ExpiresIn!,
      };
    } catch (error) {
      console.error('Token refresh error:', error);
      throw error;
    }
  }

  async getUser(accessToken: string): Promise<CognitoUser> {
    try {
      const command = new GetUserCommand({
        AccessToken: accessToken,
      });

      const response = await this.client.send(command);

      const emailAttr = response.UserAttributes?.find(
        (attr) => attr.Name === 'email'
      );
      const emailVerifiedAttr = response.UserAttributes?.find(
        (attr) => attr.Name === 'email_verified'
      );

      return {
        id: response.Username!,
        email: emailAttr?.Value || '',
        emailVerified: emailVerifiedAttr?.Value === 'true',
      };
    } catch (error) {
      console.error('Get user error:', error);
      throw error;
    }
  }

  async resendConfirmationCode(email: string): Promise<void> {
    try {
      const command = new ResendConfirmationCodeCommand({
        ClientId: this.clientId,
        Username: email,
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Resend confirmation code error:', error);
      throw error;
    }
  }
}
```

#### 4. TokenManager Implementation

**File**: `src/services/auth/token-manager.service.ts`

```typescript
import { AuthTokens } from './cognito.service';

export class TokenManager {
  private static readonly ACCESS_TOKEN_KEY = 'lingolocal_access_token';
  private static readonly REFRESH_TOKEN_KEY = 'lingolocal_refresh_token';
  private static readonly ID_TOKEN_KEY = 'lingolocal_id_token';
  private static readonly TOKEN_EXPIRY_KEY = 'lingolocal_token_expiry';

  static setTokens(tokens: AuthTokens): void {
    const expiryTime = Date.now() + tokens.expiresIn * 1000;
    
    localStorage.setItem(this.ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, tokens.refreshToken);
    localStorage.setItem(this.ID_TOKEN_KEY, tokens.idToken);
    localStorage.setItem(this.TOKEN_EXPIRY_KEY, expiryTime.toString());
  }

  static getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  static getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  static getIdToken(): string | null {
    return localStorage.getItem(this.ID_TOKEN_KEY);
  }

  static isAccessTokenExpired(): boolean {
    const expiryTime = localStorage.getItem(this.TOKEN_EXPIRY_KEY);
    if (!expiryTime) return true;

    const expiry = parseInt(expiryTime, 10);
    // Consider token expired 5 minutes before actual expiry
    return Date.now() >= expiry - 5 * 60 * 1000;
  }

  static clearTokens(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.ID_TOKEN_KEY);
    localStorage.removeItem(this.TOKEN_EXPIRY_KEY);
  }

  static scheduleTokenRefresh(callback: () => Promise<void>): NodeJS.Timeout | null {
    const expiryTime = localStorage.getItem(this.TOKEN_EXPIRY_KEY);
    if (!expiryTime) return null;

    const expiry = parseInt(expiryTime, 10);
    const timeUntilRefresh = expiry - Date.now() - 5 * 60 * 1000; // 5 min before expiry

    if (timeUntilRefresh <= 0) {
      callback();
      return null;
    }

    return setTimeout(() => {
      callback();
    }, timeUntilRefresh);
  }
}
```

#### 5. Updated AuthProvider Implementation

**File**: `src/providers/AuthProvider.tsx`

```typescript
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { CognitoService, type CognitoUser } from '@/services/auth/cognito.service';
import { TokenManager } from '@/services/auth/token-manager.service';
import { useQueryClient } from '@tanstack/react-query';

interface AuthContextType {
  user: CognitoUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  confirmSignUp: (email: string, code: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const cognitoService = new CognitoService({
  region: import.meta.env.VITE_AWS_REGION,
  userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
  clientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
});

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<CognitoUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const checkAuthStatus = useCallback(async () => {
    try {
      const accessToken = TokenManager.getAccessToken();
      
      if (!accessToken) {
        setIsLoading(false);
        return;
      }

      if (TokenManager.isAccessTokenExpired()) {
        await refreshSession();
        return;
      }

      const userData = await cognitoService.getUser(accessToken);
      setUser(userData);
    } catch (error) {
      console.error('Failed to check auth status:', error);
      TokenManager.clearTokens();
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  useEffect(() => {
    // Schedule automatic token refresh
    const timeout = TokenManager.scheduleTokenRefresh(refreshSession);
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [user]);

  const signUp = async (email: string, password: string): Promise<void> => {
    try {
      await cognitoService.signUp(email, password);
    } catch (error) {
      console.error('Sign up failed:', error);
      throw error;
    }
  };

  const confirmSignUp = async (email: string, code: string): Promise<void> => {
    try {
      await cognitoService.confirmSignUp(email, code);
    } catch (error) {
      console.error('Confirm sign up failed:', error);
      throw error;
    }
  };

  const signIn = async (email: string, password: string): Promise<void> => {
    try {
      const tokens = await cognitoService.signIn(email, password);
      TokenManager.setTokens(tokens);

      const userData = await cognitoService.getUser(tokens.accessToken);
      setUser(userData);
    } catch (error) {
      console.error('Sign in failed:', error);
      throw error;
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      const accessToken = TokenManager.getAccessToken();
      if (accessToken) {
        await cognitoService.signOut(accessToken);
      }
    } catch (error) {
      console.error('Sign out failed:', error);
    } finally {
      TokenManager.clearTokens();
      setUser(null);
      
      // Clear TanStack Query cache
      queryClient.clear();
    }
  };

  const refreshSession = async (): Promise<void> => {
    try {
      const refreshToken = TokenManager.getRefreshToken();
      
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const tokens = await cognitoService.refreshTokens(refreshToken);
      TokenManager.setTokens(tokens);

      const userData = await cognitoService.getUser(tokens.accessToken);
      setUser(userData);
    } catch (error) {
      console.error('Token refresh failed:', error);
      TokenManager.clearTokens();
      setUser(null);
      throw error;
    }
  };

  const getAccessToken = async (): Promise<string | null> => {
    try {
      if (TokenManager.isAccessTokenExpired()) {
        await refreshSession();
      }
      return TokenManager.getAccessToken();
    } catch (error) {
      console.error('Failed to get access token:', error);
      return null;
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    signUp,
    confirmSignUp,
    signIn,
    signOut,
    refreshSession,
    getAccessToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

### Directory Structure

```
src/
├── components/
│   ├── auth/
│   │   ├── SignInForm.tsx
│   │   ├── SignUpForm.tsx
│   │   ├── ProtectedRoute.tsx
│   │   └── EmailVerificationPrompt.tsx
│   └── ui/
│       └── (existing Shadcn components)
├── pages/
│   ├── LandingPage.tsx
│   └── (existing pages)
├── providers/
│   ├── AuthProvider.tsx (updated)
│   └── QueryProvider.tsx (existing)
├── services/
│   └── auth/
│       ├── cognito.service.ts
│       ├── token-manager.service.ts
│       └── auth-error-handler.ts
└── hooks/
    └── useAuth.ts (re-export from AuthProvider)
```

### Route Protection

Update `App.tsx` to protect routes:

```typescript
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/translation"
            element={
              <ProtectedRoute>
                <ChatLayout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/search-history"
            element={
              <ProtectedRoute>
                <SearchHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPanel />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
```

## Security Considerations

### 1. Token Storage

- **Access tokens**: Stored in localStorage (acceptable for SPAs with HTTPS)
- **Refresh tokens**: Stored in localStorage with automatic rotation
- **Never store**: Passwords, raw credentials, or sensitive user data

### 2. HTTPS Enforcement

- All communication with Cognito uses HTTPS
- CloudFront distribution enforces HTTPS redirect
- No credentials transmitted over insecure connections

### 3. CSRF Protection

- Cognito handles CSRF protection internally
- State parameter used in OAuth flows
- Token-based authentication prevents CSRF attacks

### 4. XSS Prevention

- React automatically escapes output
- No use of `dangerouslySetInnerHTML` in auth components
- Content Security Policy headers in CloudFront

### 5. Password Security

- Passwords never stored in browser storage
- Cognito enforces complexity requirements
- Passwords transmitted only during authentication
- Clear password fields after submission

### 6. Rate Limiting

- Cognito provides built-in rate limiting
- Frontend implements exponential backoff on errors
- User-friendly messages for rate limit errors

### 7. Session Management

- Automatic token refresh before expiry
- Secure logout clears all tokens
- Session timeout after token expiry
- No persistent sessions without refresh token

## Deployment Considerations

### 1. Environment Configuration

**Development** (`.env.development`):
```env
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=<dev-pool-id>
VITE_COGNITO_CLIENT_ID=<dev-client-id>
```

**Production** (`.env.production`):
```env
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=<prod-pool-id>
VITE_COGNITO_CLIENT_ID=<prod-client-id>
```

### 2. CDK Deployment

The Cognito User Pool is already deployed via CDK. After deployment:

1. Get User Pool ID from CDK output:
   ```bash
   aws cloudformation describe-stacks \
     --stack-name LingoLocalStack \
     --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
     --output text
   ```

2. Get Client ID from Cognito console or CDK output

3. Update environment variables in frontend deployment

### 3. CloudFront Configuration

Ensure CloudFront distribution has:
- HTTPS redirect enabled
- Security headers configured
- Proper CORS settings for API Gateway

### 4. Monitoring

Set up CloudWatch alarms for:
- Failed authentication attempts
- Token refresh failures
- Cognito service errors
- Unusual authentication patterns

### 5. Cost Monitoring

- Monitor Monthly Active Users (MAU)
- Stay within 50,000 MAU free tier limit
- Set up billing alerts at 80% of free tier

## Performance Optimization

### 1. Bundle Size

- Use modular AWS SDK v3 imports (reduces bundle by ~80%)
- Lazy load authentication components
- Code split auth routes

### 2. Cold Start Optimization

- Minimize CognitoService initialization
- Cache service instance in AuthProvider
- Preload critical auth components

### 3. Token Refresh Strategy

- Refresh 5 minutes before expiry
- Background refresh during user activity
- Avoid refresh during critical operations

### 4. Offline Behavior

- Cache user data in localStorage
- Graceful degradation when offline
- Queue auth operations for retry

## Accessibility Compliance

### WCAG 2.1 AA Requirements

1. **Keyboard Navigation**
   - All forms navigable with Tab/Shift+Tab
   - Enter key submits forms
   - Escape key closes modals

2. **Screen Reader Support**
   - ARIA labels on all inputs
   - ARIA live regions for errors
   - Proper heading hierarchy

3. **Visual Design**
   - 4.5:1 contrast ratio for text
   - 3:1 contrast ratio for interactive elements
   - Visible focus indicators

4. **Error Handling**
   - Clear error messages
   - Focus management on errors
   - Inline validation feedback

## Future Enhancements

### Phase 2 Features

1. **Social Sign-In**
   - Google OAuth integration
   - Facebook OAuth integration
   - Apple Sign-In

2. **Multi-Factor Authentication**
   - SMS-based MFA
   - TOTP authenticator apps
   - Email-based verification codes

3. **Password Recovery**
   - Forgot password flow
   - Password reset via email
   - Security questions

4. **Account Management**
   - Change password
   - Update email address
   - Delete account

5. **Session Management**
   - View active sessions
   - Revoke sessions remotely
   - Session history

### Technical Debt

1. **Testing**
   - Increase property test coverage
   - Add E2E tests with Playwright
   - Implement visual regression tests

2. **Monitoring**
   - Add custom CloudWatch metrics
   - Implement user analytics
   - Track authentication funnel

3. **Documentation**
   - API documentation
   - User guides
   - Troubleshooting guides

## References

- [AWS Cognito Documentation](https://docs.aws.amazon.com/cognito/)
- [AWS SDK for JavaScript v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

