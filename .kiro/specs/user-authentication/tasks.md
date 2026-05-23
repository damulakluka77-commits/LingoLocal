# Implementation Plan: User Authentication

## Overview

This implementation plan converts the user authentication design into actionable coding tasks. The system provides secure user registration, sign-in, and session management using AWS Cognito. Implementation follows a progressive approach: core services first, then UI components, then integration and testing.

The authentication system integrates with the existing LingoLocal React/Vite application using TanStack Query, Shadcn UI, and AWS SDK v3. All tasks build incrementally to ensure no orphaned code.

## Tasks

- [ ] 1. Set up authentication infrastructure and core services
  - Install AWS Cognito SDK dependencies (@aws-sdk/client-cognito-identity-provider)
  - Create environment variables for Cognito configuration (user pool ID, client ID, region)
  - Create directory structure: src/services/auth/, src/components/auth/, src/hooks/
  - _Requirements: 7.1, 7.6_

- [ ] 2. Implement CognitoService for AWS integration
  - [ ] 2.1 Create CognitoService class with AWS SDK v3 client initialization
    - Implement constructor with region, userPoolId, and clientId configuration
    - Create TypeScript interfaces: CognitoConfig, SignUpResult, AuthTokens, CognitoUser
    - _Requirements: 7.1, 7.6_

  - [ ] 2.2 Implement sign-up method with email verification
    - Use SignUpCommand to register users with email and password
    - Return user sub and code delivery details
    - Handle Cognito errors and map to user-friendly messages
    - _Requirements: 1.2, 1.5, 7.3_

  - [ ] 2.3 Implement sign-in method with token issuance
    - Use InitiateAuthCommand with USER_PASSWORD_AUTH flow
    - Return access token, refresh token, ID token, and expiry time
    - Handle authentication errors (invalid credentials, unverified email)
    - _Requirements: 2.2, 2.3, 2.4, 7.4_

  - [ ] 2.4 Implement token refresh method
    - Use InitiateAuthCommand with REFRESH_TOKEN_AUTH flow
    - Return new access token while preserving refresh token
    - Handle refresh token expiry errors
    - _Requirements: 2.7, 7.5_

  - [ ] 2.5 Implement sign-out and user retrieval methods
    - Use GlobalSignOutCommand to invalidate all tokens
    - Use GetUserCommand to fetch user attributes
    - Implement confirmSignUp and resendConfirmationCode methods
    - _Requirements: 3.2, 1.6, 1.7_

  - [ ]* 2.6 Write property test for CognitoService
    - **Property 1: Valid credentials create authenticated sessions**
    - **Validates: Requirements 1.2, 2.2, 2.6**

- [ ] 3. Implement TokenManager for secure token storage
  - [ ] 3.1 Create TokenManager class with localStorage operations
    - Implement setTokens to store access, refresh, ID tokens and expiry time
    - Implement getAccessToken, getRefreshToken, getIdToken methods
    - Implement isAccessTokenExpired with 5-minute buffer before expiry
    - Implement clearTokens to remove all authentication data
    - _Requirements: 2.6, 3.4, 4.1, 12.3_

  - [ ] 3.2 Implement automatic token refresh scheduling
    - Create scheduleTokenRefresh method with setTimeout
    - Calculate time until refresh (5 minutes before expiry)
    - Return timeout handle for cleanup
    - _Requirements: 2.7, 4.5_

  - [ ]* 3.3 Write property test for TokenManager
    - **Property 5: Logout clears all authentication data**
    - **Validates: Requirements 3.2, 3.4, 12.5**

  - [ ]* 3.4 Write property test for password storage
    - **Property 16: Passwords are never stored in browser storage**
    - **Validates: Requirements 12.2**

- [ ] 4. Implement AuthProvider for global state management
  - [ ] 4.1 Create AuthProvider with React Context
    - Define AuthContextType interface with user, isAuthenticated, isLoading, and auth methods
    - Initialize CognitoService instance with environment variables
    - Create useState hooks for user and isLoading
    - Create useQueryClient hook for cache invalidation
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [ ] 4.2 Implement authentication state initialization
    - Create checkAuthStatus function to validate stored tokens on mount
    - Check for expired tokens and trigger refresh if needed
    - Fetch user data using valid access token
    - Clear tokens if validation fails
    - _Requirements: 4.2, 4.3, 4.4_

  - [ ] 4.3 Implement sign-up and sign-in methods
    - Create signUp wrapper that calls CognitoService.signUp
    - Create signIn wrapper that stores tokens and sets user state
    - Create confirmSignUp wrapper for email verification
    - Handle errors and propagate to UI components
    - _Requirements: 1.2, 2.2, 2.5_

  - [ ] 4.4 Implement sign-out and session refresh methods
    - Create signOut that calls Cognito, clears tokens, resets state, and clears query cache
    - Create refreshSession that uses refresh token to get new access token
    - Create getAccessToken that auto-refreshes if expired
    - Schedule automatic token refresh using TokenManager
    - _Requirements: 3.2, 3.3, 2.7, 4.5_

  - [ ] 4.5 Export useAuth hook for component access
    - Create useAuth hook that returns AuthContext
    - Throw error if used outside AuthProvider
    - _Requirements: 8.5_

  - [ ]* 4.6 Write property test for AuthProvider
    - **Property 4: Token refresh maintains authentication**
    - **Validates: Requirements 2.7, 4.5, 5.6**

  - [ ]* 4.7 Write property test for authentication state changes
    - **Property 9: Authentication state changes notify subscribers**
    - **Validates: Requirements 8.1, 8.5**

- [ ] 5. Checkpoint - Ensure core authentication services work
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement SignUpForm component
  - [ ] 6.1 Create SignUpForm with Shadcn UI components
    - Use Shadcn Form, Input, Button components
    - Create form fields: email, password, confirmPassword, acceptTerms checkbox
    - Add Lucide icons for visual feedback
    - Implement responsive layout with Tailwind CSS
    - _Requirements: 1.1, 6.6_

  - [ ] 6.2 Implement form validation and error handling
    - Validate email format using regex or validation library
    - Validate password length (minimum 8 characters)
    - Validate password complexity (uppercase, lowercase, number)
    - Validate password confirmation match
    - Display inline error messages for each field
    - _Requirements: 1.3, 1.4_

  - [ ] 6.3 Implement form submission with loading states
    - Call useAuth().signUp on form submit
    - Show loading spinner during submission
    - Display success message with email verification prompt
    - Handle errors from CognitoService (email exists, invalid password)
    - Call onSuccess callback after successful sign-up
    - _Requirements: 1.2, 1.5, 9.4_

  - [ ] 6.4 Add accessibility features
    - Add ARIA labels to all form inputs
    - Implement keyboard navigation (Tab, Enter, Escape)
    - Add ARIA live regions for error announcements
    - Ensure visible focus indicators on all interactive elements
    - _Requirements: 10.2, 10.3, 10.4, 10.5_

  - [ ]* 6.5 Write unit tests for SignUpForm
    - Test form rendering with all fields
    - Test validation error display
    - Test successful submission flow
    - Test error handling for duplicate email
    - _Requirements: 1.1, 1.3, 1.4_

  - [ ]* 6.6 Write property test for password validation
    - **Property 2: Invalid password length is rejected**
    - **Validates: Requirements 1.4**

- [ ] 7. Implement SignInForm component
  - [ ] 7.1 Create SignInForm with Shadcn UI components
    - Use Shadcn Form, Input, Button components
    - Create form fields: email, password
    - Add Lucide icons for visual feedback
    - Implement responsive layout with Tailwind CSS
    - _Requirements: 2.1, 6.5_

  - [ ] 7.2 Implement form validation and error handling
    - Validate email format
    - Validate password length (minimum 8 characters)
    - Display inline error messages
    - Map Cognito errors to user-friendly messages
    - _Requirements: 2.3, 2.4, 9.4, 9.5_

  - [ ] 7.3 Implement form submission with loading states
    - Call useAuth().signIn on form submit
    - Show loading spinner during authentication
    - Redirect to /translation on success
    - Handle errors (invalid credentials, unverified email, rate limiting)
    - Clear password field on error
    - _Requirements: 2.2, 2.5, 9.1, 9.3_

  - [ ] 7.4 Add accessibility features
    - Add ARIA labels to all form inputs
    - Implement keyboard navigation
    - Add ARIA live regions for error announcements
    - Ensure visible focus indicators
    - Move focus to error message on validation failure
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.7_

  - [ ]* 7.5 Write unit tests for SignInForm
    - Test form rendering
    - Test validation
    - Test successful sign-in with redirect
    - Test error handling for invalid credentials
    - Test error handling for unverified email
    - _Requirements: 2.1, 2.3, 2.4_

  - [ ]* 7.6 Write property test for unverified users
    - **Property 3: Unverified users cannot sign in**
    - **Validates: Requirements 1.6**

- [ ] 8. Implement LandingPage component
  - [ ] 8.1 Create LandingPage with hero section
    - Display application name "LingoLocal"
    - Display tagline "Real-time cultural translator for humanitarian workers"
    - Add feature highlights (3-4 key benefits)
    - Use Shadcn Card components for feature display
    - Implement responsive layout with Tailwind CSS
    - _Requirements: 6.1, 6.2_

  - [ ] 8.2 Implement sign-in/sign-up toggle functionality
    - Add toggle buttons for switching between forms
    - Conditionally render SignInForm or SignUpForm based on state
    - Implement smooth transitions between forms
    - Pass onSwitchToSignUp and onSwitchToSignIn callbacks to forms
    - _Requirements: 6.3, 6.4, 6.5, 6.6_

  - [ ] 8.3 Add redirect logic for authenticated users
    - Use useAuth hook to check authentication status
    - Redirect to /translation if user is already authenticated
    - Show loading spinner while checking auth status
    - _Requirements: 6.7_

  - [ ] 8.4 Add accessibility features
    - Implement proper heading hierarchy (h1 for title)
    - Ensure keyboard navigation works for all interactive elements
    - Add ARIA labels where needed
    - Test with screen readers
    - _Requirements: 10.1, 10.3_

  - [ ]* 8.5 Write unit tests for LandingPage
    - Test rendering of hero section and features
    - Test toggle between sign-in and sign-up forms
    - Test redirect for authenticated users
    - Test accessibility with jest-axe
    - _Requirements: 6.1, 6.2, 6.7_

- [ ] 9. Implement ProtectedRoute component
  - [ ] 9.1 Create ProtectedRoute wrapper component
    - Accept children and optional redirectTo prop
    - Use useAuth hook to check authentication status
    - Show loading spinner while checking auth (isLoading state)
    - Redirect to landing page if unauthenticated
    - Render children if authenticated
    - _Requirements: 5.1, 3.5_

  - [ ] 9.2 Handle token expiry during navigation
    - Check for expired tokens before rendering
    - Attempt token refresh if expired
    - Redirect to landing page if refresh fails
    - _Requirements: 5.6, 4.4_

  - [ ]* 9.3 Write unit tests for ProtectedRoute
    - Test loading state display
    - Test redirect for unauthenticated users
    - Test rendering children for authenticated users
    - Test token expiry handling
    - _Requirements: 5.1, 5.6_

  - [ ]* 9.4 Write property test for route protection
    - **Property 6: Unauthenticated users cannot access protected routes**
    - **Validates: Requirements 3.5, 5.1**

  - [ ]* 9.5 Write property test for authenticated access
    - **Property 8: Authenticated users can access protected routes**
    - **Validates: Requirements 5.5**

- [ ] 10. Implement AuthErrorHandler utility
  - [ ] 10.1 Create error mapping service
    - Map Cognito error codes to user-friendly messages
    - Define UserFriendlyError interface with message, field, and code
    - Handle errors: UserNotFoundException, NotAuthorizedException, UserNotConfirmedException, UsernameExistsException, InvalidPasswordException, TooManyRequestsException, NetworkError
    - Implement logError method for debugging without exposing sensitive data
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

  - [ ]* 10.2 Write property test for error message security
    - **Property 10: Error messages are user-friendly and secure**
    - **Validates: Requirements 9.4, 9.5, 9.6**

- [ ] 11. Checkpoint - Ensure all UI components work
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Integrate authentication with application routing
  - [ ] 12.1 Update App.tsx with protected routes
    - Wrap AuthProvider around entire application
    - Wrap translation, search-history, and settings routes with ProtectedRoute
    - Add LandingPage route at root path "/"
    - Ensure proper route hierarchy
    - _Requirements: 5.2, 5.3, 5.4, 6.7_

  - [ ] 12.2 Add logout button to application header
    - Update existing header/navigation component
    - Add logout button that calls useAuth().signOut
    - Show button only when user is authenticated
    - Redirect to landing page after logout
    - _Requirements: 3.1, 3.3_

  - [ ]* 12.3 Write integration tests for routing
    - Test navigation from landing page to protected routes after sign-in
    - Test redirect to landing page after logout
    - Test direct access to protected routes without authentication
    - _Requirements: 2.5, 3.3, 5.1_

- [ ] 13. Implement API request authentication
  - [ ] 13.1 Update API client with token injection
    - Modify existing API client to include Authorization header
    - Use useAuth().getAccessToken to get current token
    - Implement automatic token refresh on 401 responses
    - Handle authentication errors gracefully
    - _Requirements: 2.6, 2.7, 5.6_

  - [ ]* 13.2 Write unit tests for authenticated API requests
    - Test Authorization header inclusion
    - Test automatic token refresh on 401
    - Test error handling for expired tokens
    - _Requirements: 2.6, 2.7_

- [ ] 14. Implement offline authentication behavior
  - [ ] 14.1 Add offline detection and messaging
    - Create useOnlineStatus hook or use existing offline detection
    - Disable sign-in and sign-up buttons when offline
    - Display message "Authentication requires internet connection"
    - Maintain authenticated session using cached tokens when offline
    - _Requirements: 11.1, 11.2, 11.3_

  - [ ] 14.2 Handle token expiry while offline
    - Display message when tokens expire offline
    - Re-enable authentication when connectivity restored
    - Implement retry logic for queued auth operations
    - _Requirements: 11.4, 11.5_

  - [ ]* 14.3 Write property test for offline session persistence
    - **Property 15: Offline sessions persist with cached tokens**
    - **Validates: Requirements 11.3**

- [ ] 15. Add accessibility enhancements
  - [ ] 15.1 Implement focus management
    - Ensure focus moves to first form field when forms appear
    - Move focus to error messages when validation fails
    - Trap focus in modals if any are used
    - Restore focus after modal close
    - _Requirements: 10.3, 10.7_

  - [ ] 15.2 Add ARIA live regions for dynamic content
    - Add live region for authentication status changes
    - Add live region for form validation errors
    - Add live region for loading states
    - _Requirements: 10.4_

  - [ ] 15.3 Verify color contrast and focus indicators
    - Ensure all text meets 4.5:1 contrast ratio
    - Ensure interactive elements meet 3:1 contrast ratio
    - Verify visible focus indicators on all interactive elements
    - Test with browser accessibility tools
    - _Requirements: 10.5, 10.6_

  - [ ]* 15.4 Write accessibility tests
    - **Property 11: Form inputs have accessibility labels**
    - **Validates: Requirements 10.2**

  - [ ]* 15.5 Write accessibility tests for keyboard navigation
    - **Property 12: Interactive elements are keyboard accessible**
    - **Validates: Requirements 10.3**

  - [ ]* 15.6 Write accessibility tests for ARIA announcements
    - **Property 13: Validation errors have ARIA announcements**
    - **Validates: Requirements 10.4**

  - [ ]* 15.7 Write accessibility tests for focus indicators
    - **Property 14: Interactive elements have visible focus indicators**
    - **Validates: Requirements 10.5, 10.6**

- [ ] 16. Add email verification flow (optional enhancement)
  - [ ] 16.1 Create EmailVerificationPrompt component
    - Display after successful sign-up
    - Show message about verification email sent
    - Provide "Resend verification email" button
    - Call cognitoService.resendConfirmationCode on click
    - _Requirements: 1.5, 1.7_

  - [ ]* 16.2 Write unit tests for EmailVerificationPrompt
    - Test rendering of verification message
    - Test resend functionality
    - Test error handling
    - _Requirements: 1.5, 1.7_

- [ ] 17. Final checkpoint - End-to-end testing
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The AWS Cognito User Pool is already deployed via CDK infrastructure
- Environment variables (VITE_COGNITO_USER_POOL_ID, VITE_COGNITO_CLIENT_ID) must be configured before implementation
- All authentication components use TypeScript for type safety
- Shadcn UI components provide built-in accessibility features
- TanStack Query cache is cleared on logout to prevent data leakage
