# Implementation Plan: LingoLocal Core Translation Application

## Overview

This implementation plan breaks down the LingoLocal core translation application into discrete, incremental tasks. The approach follows an offline-first, serverless architecture using React, TanStack Query, AWS Lambda, DynamoDB, and Amazon Bedrock. Each task builds on previous work, with property-based tests integrated throughout to validate correctness properties from the design document.

## Tasks

- [ ] 1. Set up project infrastructure and core configuration
  - [x] 1.1 Initialize Vite + React + TypeScript project

  - [x] 1.2 Configure Tailwind CSS and Shadcn UI
  
  - [x] 1.3 Set up AWS CDK infrastructure project
  
  - [x] 1.4 Configure environment variables and AWS SDK v3
  
  - [x] 1.5 Install TanStack Query and configure persistence
  
  - [x] 1.6 Set up Vitest testing framework
  
  - [x] 1.7 Configure service worker with Workbox
  - _Requirements: 6.1, 7.4, 7.5, 10.7_

- [x] 2. Implement AWS backend infrastructure with CDK
  - [x] 2.1 Create DynamoDB tables (Translations, Cultural Lexicon, Users)
    - Define table schemas with partition and sort keys
    - Configure GSIs for language pair and category queries
    - Set up TTL for automatic 90-day deletion
    - Enable encryption at rest
    - _Requirements: 5.1, 8.1, 12.2, 12.7_
  
  - [x] 2.2 Create Lambda functions for translation and cultural analysis
    - Implement Translation Lambda handler
    - Implement Cultural Analysis Lambda handler
    - Implement History Lambda handler
    - Configure Lambda environment variables and IAM roles
    - Set memory to 512MB and timeout to 30 seconds
    - _Requirements: 2.1, 2.2, 2.3, 8.3_
  
  - [x] 2.3 Set up API Gateway HTTP API
    - Create API Gateway with CORS configuration
    - Define routes: POST /translations, GET /history, DELETE /translations/{id}
    - Integrate Lambda functions with API Gateway
    - Configure request validation
    - _Requirements: 2.1, 8.3, 8.7_
  
  - [x] 2.4 Configure AWS Cognito for authentication
    - Create Cognito User Pool
    - Configure user attributes and password policies
    - Set up API Gateway authorizer
    - _Requirements: 12.4_

- [x] 3. Implement core AWS service abstractions
  - [x] 3.1 Create DynamoDB service layer
    - Implement putItem, getItem, query methods
    - Add marshalling/unmarshalling utilities
    - Implement error handling with exponential backoff
    - _Requirements: 5.1, 10.5_
  
  - [x] 3.2 Write property test for DynamoDB service
    - **Property 17: Lexicon Storage**
    - **Validates: Requirements 5.1**
  
  - [x] 3.3 Create Bedrock service layer
    - Implement invokeModel method with Claude 3 Sonnet
    - Add request/response caching with 1-hour TTL
    - Implement rate limit handling
    - _Requirements: 2.1, 10.3, 11.3_
  
  - [x] 3.4 Write property test for Bedrock caching
    - **Property 43: Bedrock Request Caching**
    - **Validates: Requirements 10.3**

- [x] 4. Implement translation service with cultural analysis
  - [x] 4.1 Create Translation Service
    - Implement translate method calling Bedrock
    - Implement storeTranslation method for DynamoDB persistence
    - Add input validation (max 5000 characters)
    - _Requirements: 2.1, 8.1, 8.2_
  
  - [x] 4.2 Write property test for translation request processing
    - **Property 1: Translation Request Processing**
    - **Validates: Requirements 2.1**
  
  - [x] 4.3 Write property test for translation persistence
    - **Property 32: Translation Persistence**
    - **Property 33: Translation Record Completeness**
    - **Validates: Requirements 8.1, 8.2**
  
  - [x] 4.4 Create Cultural Analysis Service with Strands Agents logic
    - Implement analyze method with multi-step reasoning
    - Implement detectProverbs method
    - Implement detectTaboos method
    - Implement retrieveCulturalContext method
    - Implement generateSensitivityAlerts method
    - Add confidence score calculation
    - Log all reasoning steps
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 9.2, 9.5, 9.6_
  
  - [x] 4.5 Write property test for cultural element detection
    - **Property 2: Cultural Element Detection**
    - **Property 3: Taboo Detection**
    - **Validates: Requirements 2.2, 2.3**
  
  - [x] 4.6 Write property test for reasoning pipeline execution
    - **Property 38: Reasoning Pipeline Execution**
    - **Validates: Requirements 9.2**
  
  - [x] 4.7 Create Lexicon Service
    - Implement getContext method for phrase lookup
    - Implement storeContext method for new entries
    - Add usage count tracking for caching decisions
    - _Requirements: 2.4, 5.1, 5.2, 5.4_
  
  - [x] 4.8 Write property test for lexicon fallback generation
    - **Property 20: Lexicon Fallback Generation**
    - **Validates: Requirements 5.5**

- [x] 5. Checkpoint - Verify backend services
  - Deploy CDK stack to AWS
  - Test Lambda functions via API Gateway
  - Verify DynamoDB table creation and data persistence
  - Ensure all tests pass, ask the user if questions arise

- [-] 6. Implement frontend state management and API integration
  - [x] 6.1 Set up TanStack Query with persistence
    - Configure QueryClient with stale/cache times
    - Set up PersistQueryClientProvider with localStorage
    - Create query client wrapper component
    - _Requirements: 6.2, 10.7_
  
  - [x] 6.2 Create API client service
    - Implement translateText API call
    - Implement getTranslationHistory API call
    - Implement deleteTranslation API call
    - Add request/response interceptors for auth tokens
    - Implement error handling and retry logic
    - _Requirements: 2.1, 8.3, 8.7, 11.7_
  
  - [x] 6.3 Write property test for recoverable error retry
    - **Property 50: Recoverable Error Retry**
    - **Validates: Requirements 11.7**
  
  - [x] 6.4 Create useTranslation hook
    - Implement query with caching configuration
    - Add enabled flag for conditional fetching
    - Return translation, cultural cards, and sensitivity alerts
    - _Requirements: 2.1, 3.1, 4.1_
  
  - [x] 6.5 Create useTranslationHistory hook
    - Implement query with search and filter parameters
    - Add pagination support
    - _Requirements: 8.3, 8.4_
  
  - [x] 6.6 Write property test for history search
    - **Property 34: History Search**
    - **Validates: Requirements 8.4**

- [-] 7. Implement offline support and PWA capabilities
  - [x] 7.1 Configure service worker with Workbox
    - Set up precaching for app shell and assets
    - Implement runtime caching for API responses
    - Add offline fallback page
    - _Requirements: 6.1, 6.2_
  
  - [x] 7.2 Create IndexedDB offline cache
    - Set up database with translations, culturalLexicon, and offlineQueue stores
    - Implement LRU eviction for 100-translation limit
    - Add indexes for efficient querying
    - _Requirements: 6.3, 6.5_
  
  - [x] 7.3 Write property test for cache size management
    - **Property 24: Cache Size Management**
    - **Validates: Requirements 6.5**
  
  - [x] 7.4 Create offline queue manager
    - Implement enqueue method for offline requests
    - Implement processQueue method for sync when online
    - Add retry logic with max 3 attempts
    - _Requirements: 6.4, 6.6_
  
  - [ ]* 7.5 Write property test for offline request queuing
    - **Property 23: Offline Request Queuing**
    - **Property 25: Queue Synchronization**
    - **Validates: Requirements 6.4, 6.6**
    
  - [x] 7.6 Create useOfflineStatus hook
    - Monitor navigator.onLine events
    - Track queued requests count
    - Implement syncQueue function
    - _Requirements: 6.7_
  
  - [ ]* 7.7 Write property test for connectivity status display
    - **Property 26: Connectivity Status Display**
    - **Validates: Requirements 6.7**

- [ ] 8. Implement speech input component
  - [x] 8.1 Create SpeechInput component
    - Implement Web Speech API integration
    - Add microphone permission handling
    - Implement audio level visualization
    - Add fallback to Amazon Polly when browser API unavailable
    - Display recognized text for confirmation
    - _Requirements: 1.1, 1.2, 1.3, 1.4_
  
  - [ ]* 8.2 Write property test for speech conversion display
    - **Property 54: Speech Conversion Display**
    - **Validates: Requirements 1.4**
  
  - [ ]* 8.3 Write property test for speech error handling
    - **Property 55: Speech Error Handling**
    - **Validates: Requirements 1.5**
  
  - [x] 8.4 Write unit tests for SpeechInput component
    - Test microphone activation
    - Test permission denied scenario
    - Test Polly fallback
    - _Requirements: 1.1, 1.2, 1.3_

- [ ] 9. Implement translation and cultural context UI components
  - [x] 9.1 Create TranslationCard component
    - Display original and translated text
    - Show cultural cards and sensitivity alerts
    - Implement expand/collapse for cards
    - Add favorite toggle button
    - Use Shadcn UI Card component
    - _Requirements: 3.1, 3.3, 8.6_
  
  - [ ]* 9.2 Write property test for card interaction
    - **Property 8: Card Interaction**
    - **Validates: Requirements 3.3**
  
  - [x] 9.3 Create CulturalContextCard component
    - Display phrase, literal translation, cultural meaning, usage context
    - Implement bottom sheet on mobile, popover on desktop
    - Add visual type indicators (proverb vs taboo)
    - Allow dismissal without affecting translation
    - Use Shadcn UI Sheet and Popover components
    - _Requirements: 3.2, 3.5, 3.6, 7.6_
  
  - [ ]* 9.4 Write property test for cultural card completeness
    - **Property 7: Cultural Card Completeness**
    - **Validates: Requirements 3.2**
  
  - [ ]* 9.5 Write property test for card dismissal independence
    - **Property 10: Card Dismissal Independence**
    - **Validates: Requirements 3.5**
  
  - [x] 9.6 Create SensitivityAlert component
    - Display topic, reason, severity, and alternatives
    - Implement distinct urgent styling
    - Highlight relevant text portion
    - Add acknowledgment button with logging
    - Use Shadcn UI Alert component
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [ ]* 9.7 Write property test for alert completeness
    - **Property 13: Alert Completeness**
    - **Validates: Requirements 4.2**
  
  - [ ]* 9.8 Write property test for alert acknowledgment logging
    - **Property 15: Alert Acknowledgment Logging**
    - **Validates: Requirements 4.5**
  
  - [x] 9.9 Write unit tests for UI components
    - Test TranslationCard rendering with various data
    - Test CulturalContextCard expand/collapse
    - Test SensitivityAlert acknowledgment
    - Test visual styling differences
    - _Requirements: 3.1, 3.2, 3.3, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4_

- [ ] 10. Implement translation history and search
  - [x] 10.1 Create TranslationHistory component
    - Display list of recent translations
    - Implement search by text content
    - Add language pair filter
    - Show favorites section
    - Handle offline mode with cached data
    - Use Shadcn UI Table or List component
    - _Requirements: 8.3, 8.4, 8.5, 8.6_
  
  - [ ]* 10.2 Write property test for offline history access
    - **Property 35: Offline History Access**
    - **Validates: Requirements 8.5**
  
  - [ ]* 10.3 Write property test for translation favoriting
    - **Property 36: Translation Favoriting**
    - **Validates: Requirements 8.6**
  
  - [x] 10.4 Implement translation deletion
    - Add delete button to history items
    - Implement deletion from both DynamoDB and cache
    - Show confirmation dialog
    - _Requirements: 8.7_
  
  - [ ]* 10.5 Write property test for deletion consistency
    - **Property 37: Translation Deletion Consistency**
    - **Validates: Requirements 8.7**

- [ ] 11. Implement responsive design and mobile optimization
  - [x] 11.1 Create responsive layout components
    - Implement mobile-first responsive grid
    - Add breakpoint-based component switching
    - Ensure 44px minimum touch targets on mobile
    - Test rendering from 320px to 2560px width
    - _Requirements: 7.1, 7.2_
  
  - [ ]* 11.2 Write property test for screen size rendering
    - **Property 28: Screen Size Rendering**
    - **Validates: Requirements 7.1**
  
  - [ ]* 11.3 Write property test for touch target sizing
    - **Property 29: Touch Target Sizing**
    - **Validates: Requirements 7.2**
  
  - [x] 11.4 Implement orientation change handling
    - Preserve user input across orientation changes
    - Adjust layout for landscape/portrait
    - _Requirements: 7.3_
  
  - [ ]* 11.5 Write property test for orientation preservation
    - **Property 30: Orientation Preservation**
    - **Validates: Requirements 7.3**
  
  - [x] 11.6 Implement theme support
    - Add light/dark theme toggle
    - Respect system theme preferences
    - Configure Tailwind dark mode
    - _Requirements: 7.7_
  
  - [ ]* 11.7 Write property test for theme support
    - **Property 31: Theme Support**
    - **Validates: Requirements 7.7**

- [ ] 12. Implement error handling and user feedback
  - [x] 12.1 Create ErrorHandler utility
    - Implement error classification logic
    - Map errors to user-friendly messages
    - Add severity levels and action recommendations
    - _Requirements: 11.1_
  
  - [ ]* 12.2 Write property test for translation failure messaging
    - **Property 45: Translation Failure Messaging**
    - **Validates: Requirements 11.1**
  
  - [x] 12.3 Create OfflineStatusBanner component
    - Display connectivity status
    - Show queued requests count
    - Offer retry button when online
    - Use Shadcn UI Banner component
    - _Requirements: 6.7, 11.2_
  
  - [ ]* 12.4 Write property test for network loss handling
    - **Property 46: Network Loss Handling**
    - **Validates: Requirements 11.2**
  
  - [x] 12.5 Implement rate limit handling
    - Queue requests when rate limited
    - Display delay notification to user
    - _Requirements: 11.3_
  
  - [ ]* 12.6 Write property test for rate limit queuing
    - **Property 47: Rate Limit Queuing**
    - **Validates: Requirements 11.3**
  
  - [x] 12.7 Create feedback mechanism
    - Add feedback button to UI
    - Implement feedback form
    - Store feedback in DynamoDB
    - _Requirements: 11.6_

- [ ] 13. Implement security and privacy features
  - [x] 13.1 Configure HTTPS/TLS for all connections
    - Verify API Gateway uses HTTPS
    - Configure CloudFront with SSL certificate
    - _Requirements: 12.1_
  
  - [x] 13.2 Implement PII detection and filtering
    - Add PII detection to translation storage
    - Require user consent for PII storage
    - _Requirements: 12.3_
  
  - [ ]* 13.3 Write property test for PII exclusion
    - **Property 51: PII Exclusion**
    - **Validates: Requirements 12.3**
  
  - [x] 13.4 Implement logout data clearing
    - Clear IndexedDB cache on logout
    - Clear localStorage sensitive data
    - Clear TanStack Query cache
    - _Requirements: 12.6_
  
  - [ ]* 13.5 Write property test for logout data clearing
    - **Property 52: Logout Data Clearing**
    - **Validates: Requirements 12.6**
  
  - [x] 13.6 Implement data retention policy
    - Configure DynamoDB TTL for 90-day deletion
    - Add cleanup Lambda for expired data
    - _Requirements: 12.7_
  
  - [ ]* 13.7 Write property test for automatic data retention
    - **Property 53: Automatic Data Retention**
    - **Validates: Requirements 12.7**

- [ ] 14. Implement main application and routing
  - [x] 14.1 Create main App component
    - Set up React Router for navigation
    - Implement authentication flow
    - Add global error boundary
    - Configure TanStack Query provider
    - _Requirements: 12.4_
  
  - [x] 14.2 Create main translation page
    - Integrate SpeechInput component
    - Add text input field
    - Add language selection dropdowns
    - Display TranslationCard with results
    - Show OfflineStatusBanner
    - _Requirements: 1.1, 2.1, 6.7_
  
  - [x] 14.3 Create history page
    - Integrate TranslationHistory component
    - Add search and filter controls
    - _Requirements: 8.3, 8.4_
  
  - [x] 14.4 Create settings page
    - Add theme toggle
    - Add data clearing options
    - Add feedback form link
    - _Requirements: 7.7, 12.5, 11.6_

- [x] 15. Checkpoint - Integration testing
  - Test complete translation flow end-to-end
  - Verify offline mode works correctly
  - Test speech input with various browsers
  - Verify cultural cards and alerts display properly
  - Test responsive design on multiple devices
  - Ensure all tests pass, ask the user if questions arise

- [ ] 16. Implement session context and conversation flow
  - [x] 16.1 Create session context manager
    - Implement session storage for conversation history
    - Add context retrieval for multi-turn conversations
    - _Requirements: 9.4_
  
  - [ ]* 16.2 Write property test for session context maintenance
    - **Property 40: Session Context Maintenance**
    - **Validates: Requirements 9.4**
  
  - [x] 16.3 Implement ambiguity handling
    - Detect ambiguous cultural elements
    - Generate clarifying questions via Bedrock
    - Display clarification UI to user
    - _Requirements: 9.3_
  
  - [ ]* 16.4 Write property test for ambiguity handling
    - **Property 39: Ambiguity Handling**
    - **Validates: Requirements 9.3**

- [ ] 17. Performance optimization and monitoring
  - [x] 17.1 Implement CloudWatch logging
    - Add structured logging to Lambda functions
    - Log reasoning steps for cultural analysis
    - Log critical errors with context
    - _Requirements: 11.5_
  
  - [ ]* 17.2 Write property test for critical error logging
    - **Property 49: Critical Error Logging**
    - **Validates: Requirements 11.5**
  
  - [x] 17.3 Optimize Lambda cold starts
    - Minimize dependencies in Lambda packages
    - Use Lambda layers for shared code
    - Configure provisioned concurrency for critical functions
    - _Requirements: 10.6_
  
  - [x] 17.4 Implement request deduplication
    - Use TanStack Query deduplication
    - Add request fingerprinting
    - _Requirements: 10.7_

- [ ] 18. Final testing and deployment preparation
  - [x] 18.1 Run full test suite
    - Execute all unit tests
    - Execute all property-based tests (100+ iterations each)
    - Run integration tests
    - Generate coverage report (target 80%)
    - _Requirements: All_
  
  - [x] 18.2 Perform accessibility audit
    - Run axe-core on all components
    - Test keyboard navigation 
    - Verify ARIA labels
    - Test with screen reader
    - _Requirements: 7.2_
  
  - [x] 18.3 Create deployment documentation
    - Document CDK deployment steps
    - Document environment variable configuration
    - Create user guide for humanitarian workers
    - Document API endpoints
    - _Requirements: All_
  
  - [x] 18.4 Deploy to staging environment
    - Deploy CDK stack to AWS
    - Deploy frontend to S3/CloudFront or Netlify
    - Verify all services are operational
    - Test with real AWS services
    - _Requirements: All_

- [ ] 19. Final checkpoint - Production readiness
  - Verify all requirements are implemented
  - Confirm all tests pass
  - Review security configurations
  - Verify AWS Free Tier compliance
  - Ensure all tests pass, ask the user if questions arise

- [ ] 20. Implement Nigerian regional language support
  - [x] 20.1 Add Nigerian language configurations
    - Add Hausa (ha), Yoruba (yo), and Igbo (ig) to supported languages
    - Configure language selection UI with Nigerian languages
    - Add Nigerian language-specific UI guidance
    - _Requirements: 13.1, 13.2, 13.3, 13.6_
  
  - [ ]* 20.2 Write property test for Nigerian language translation
    - **Property 56: Nigerian Language Support**
    - **Validates: Requirements 13.1, 13.2, 13.3, 13.4**
  
  - [x] 20.3 Seed Cultural Lexicon with Nigerian cultural data
    - Add Hausa proverbs: 'Hannu da yawa ba ya karyewa' (Unity is strength)
    - Add Yoruba proverbs: 'Owe l'esin oro' (A proverb is the horse of speech)
    - Add Igbo proverbs and idioms
    - Add Nigerian taboos: eating with left hand, pregnancy walking restrictions
    - Add contextual greetings for each language
    - Include metadata: taboos, regionalContext, respectProtocol
    - _Requirements: 13.5, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_
  
  - [ ]* 20.4 Write property test for Nigerian proverb storage
    - **Property 65: Nigerian Proverb Storage**
    - **Validates: Requirements 15.5, 15.6**

- [ ] 21. Implement Cultural Reasoning Engine for respect protocols
  - [x] 21.1 Create respect protocol detection logic
    - Implement detectCommunicationContext method
    - Add addressee relationship detection (elder, peer, younger)
    - Add situation detection (work, meal, greeting, formal, informal)
    - Add setting detection (urban, rural)
    - _Requirements: 14.8, 14.9_
  
  - [x] 21.2 Implement Yoruba honorific protocol
    - Add logic to detect elder addressee in Yoruba context
    - Implement 'Ẹ' (honorific plural) vs 'O' (singular) transformation
    - Generate confidence scores for context detection
    - Add clarification prompts for ambiguous contexts
    - _Requirements: 14.1, 14.2, 14.8, 14.9_
  
  - [ ]* 21.3 Write property test for Yoruba honorific protocol
    - **Property 57: Yoruba Honorific Protocol**
    - **Property 60: Respect Protocol Confidence**
    - **Property 61: Ambiguous Context Clarification**
    - **Validates: Requirements 14.1, 14.2, 14.8, 14.9**
  
  - [ ]* 21.4 Write property test for Yoruba elder honorific alert
    - **Property 71: Yoruba Elder Honorific Alert**
    - **Validates: Requirements 16.4**
  
  - [x] 21.5 Implement Hausa contextual greeting suggestions
    - Detect work-related contexts for 'Sannu da aiki'
    - Detect meal-related contexts for 'Sannu da abinci'
    - Add greeting suggestions to Cultural_Context_Cards
    - _Requirements: 14.3, 14.4, 14.5_
  
  - [ ]* 21.6 Write property test for Hausa contextual greetings
    - **Property 58: Hausa Contextual Greetings**
    - **Validates: Requirements 14.3, 14.4, 14.5**
  
  - [x] 21.7 Implement Igbo register distinction
    - Detect formal vs informal contexts
    - Implement 'Ndewo' (formal) vs 'Kedu' (informal) transformation
    - Add register suggestions to Cultural_Context_Cards
    - _Requirements: 14.6, 14.7_
  
  - [ ]* 21.8 Write property test for Igbo register distinction
    - **Property 59: Igbo Register Distinction**
    - **Validates: Requirements 14.6, 14.7**

- [ ] 22. Implement Nigerian cultural context cards with enhanced metadata
  - [x] 22.1 Update CulturalContextCard component for Nigerian metadata
    - Add taboo warning display with high visual prominence
    - Add regional context indicators
    - Add respect protocol badges
    - Display proverb literal meaning and cultural significance
    - _Requirements: 15.7, 15.8_
  
  - [ ]* 22.2 Write property test for Nigerian taboo metadata
    - **Property 62: Nigerian Taboo Metadata**
    - **Validates: Requirements 15.1**
  
  - [ ]* 22.3 Write property test for food taboo flagging
    - **Property 63: Food Taboo Flagging**
    - **Validates: Requirements 15.3**
  
  - [ ]* 22.4 Write property test for pregnancy sensitivity flagging
    - **Property 64: Pregnancy Sensitivity Flagging**
    - **Validates: Requirements 15.4**
  
  - [ ]* 22.5 Write property test for proverb cultural card display
    - **Property 66: Proverb Cultural Card Display**
    - **Validates: Requirements 15.7**
  
  - [ ]* 22.6 Write property test for taboo visual prominence
    - **Property 67: Taboo Visual Prominence**
    - **Validates: Requirements 15.8**

- [ ] 23. Implement Nigerian greeting sensitivity alerts
  - [x] 23.1 Create abrupt greeting detection logic
    - Implement detectAbruptGreetings method
    - Detect brief Western-style greetings in rural contexts
    - Generate HIGH severity alerts for missing honorifics
    - _Requirements: 16.1, 16.4_
  
  - [ ]* 23.2 Write property test for abrupt greeting detection
    - **Property 68: Abrupt Greeting Detection**
    - **Validates: Requirements 16.1**
  
  - [x] 23.3 Create extended greeting pattern suggestions
    - Add explanations about traditional greeting duration
    - Include family welfare inquiry examples
    - Provide language-specific greeting patterns for Hausa, Yoruba, Igbo
    - _Requirements: 16.2, 16.3, 16.5_
  
  - [ ]* 23.4 Write property test for extended greeting explanation
    - **Property 69: Extended Greeting Explanation**
    - **Property 70: Greeting Pattern Alternatives**
    - **Property 72: Extended Greeting Examples**
    - **Validates: Requirements 16.2, 16.3, 16.5**
  
  - [x] 23.5 Implement Nigerian alert acknowledgment logging
    - Add language and cultural context metadata to logs
    - Track respect protocol acknowledgments
    - Store regional context with acknowledgments
    - _Requirements: 16.6_
  
  - [ ]* 23.6 Write property test for Nigerian alert acknowledgment logging
    - **Property 73: Nigerian Alert Acknowledgment Logging**
    - **Validates: Requirements 16.6**

- [x] 24. Integration testing for Nigerian regional support
  - Test Yoruba honorific transformations with various contexts
  - Test Hausa contextual greeting suggestions
  - Test Igbo register distinctions
  - Verify Nigerian proverb detection and display
  - Test taboo flagging for food and pregnancy contexts
  - Test abrupt greeting sensitivity alerts
  - Ensure all Nigerian-specific tests pass, ask the user if questions arise

- [ ] 25. Implement Translation Details Modal
  - [ ] 25.1 Create TranslationDetailsModal component
    - Implement modal overlay with backdrop
    - Display complete translation details (source text, translated text, language pair, confidence score, timestamp)
    - Add close button with X icon
    - Implement Escape key handler for closing modal
    - Add focus trap to keep focus within modal
    - Implement focus management to return focus to triggering element on close
    - Use ARIA attributes for accessibility (role="dialog", aria-modal="true", aria-labelledby)
    - Style with color palette (#2b2d54 background, white text)
    - _Requirements: Sidebar UI Enhancement 10.1, 10.4, 10.5, 10.6_
  
  - [ ]* 25.2 Write property test for modal completeness
    - **Property: Modal displays complete translation details**
    - **Validates: Sidebar UI Enhancement Requirements 10.4**
  
  - [ ]* 25.3 Write property test for focus management
    - **Property: Focus returns to triggering element on modal close**
    - **Validates: Sidebar UI Enhancement Requirements 10.5**
  
  - [ ] 25.4 Write unit tests for TranslationDetailsModal
    - Test modal opens when isOpen is true
    - Test modal closes on Escape key press
    - Test modal closes on backdrop click
    - Test modal closes on close button click
    - Test all translation fields are displayed
    - Test focus trap functionality
    - _Requirements: Sidebar UI Enhancement 10.1, 10.4, 10.5, 10.6_

- [ ] 26. Add click handlers for opening Translation Details Modal
  - [ ] 26.1 Update TranslationHistory component with click handlers
    - Add onTranslationClick prop to TranslationHistoryProps interface
    - Add click handler to translation items that calls onTranslationClick
    - Make translation items keyboard accessible (Enter key support)
    - Add cursor-pointer styling to clickable translation items
    - _Requirements: Sidebar UI Enhancement 10.2, 10.3_
  
  - [ ] 26.2 Integrate TranslationDetailsModal in ChatLayout
    - Add state for selectedTranslation and isDetailsModalOpen
    - Create handleTranslationClick function to open modal
    - Create handleCloseDetailsModal function to close modal
    - Pass onTranslationClick handler to TranslationHistory component
    - Render TranslationDetailsModal with state and handlers
    - _Requirements: Sidebar UI Enhancement 10.2_
  
  - [ ] 26.3 Integrate TranslationDetailsModal in SearchHistoryPage
    - Add state for selectedTranslation and isDetailsModalOpen
    - Create handleTranslationClick function to open modal
    - Create handleCloseDetailsModal function to close modal
    - Pass onTranslationClick handler to TranslationHistory component
    - Render TranslationDetailsModal with state and handlers
    - _Requirements: Sidebar UI Enhancement 10.3_
  
  - [ ] 26.4 Write unit tests for modal integration
    - Test clicking translation in sidebar opens modal
    - Test clicking translation in search page opens modal
    - Test modal displays correct translation data
    - Test closing modal clears selected translation
    - _Requirements: Sidebar UI Enhancement 10.2, 10.3_

- [ ] 27. Simplify sidebar translation display
  - [ ] 27.1 Add simplified display mode to TranslationHistory
    - Add simplified prop to TranslationHistoryProps interface (boolean, optional)
    - Implement conditional rendering based on simplified prop
    - In simplified mode: display only translated text with like/trash icons
    - In simplified mode: hide confidence scores, language labels, and timestamps
    - Ensure like and trash icons are aligned with translated text
    - Add text truncation for long translations with ellipsis
    - Maintain existing full display mode when simplified is false/undefined
    - _Requirements: Sidebar UI Enhancement 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_
  
  - [ ]* 27.2 Write property test for text truncation
    - **Property: Long translations are truncated in sidebar**
    - **Validates: Sidebar UI Enhancement Requirements 11.6**
  
  - [ ] 27.3 Update ChatLayout to use simplified display
    - Pass simplified={true} prop to TranslationHistory in sidebar
    - Verify simplified display renders correctly in sidebar
    - Ensure SearchHistoryPage continues to use full display (simplified={false} or omit prop)
    - _Requirements: Sidebar UI Enhancement 11.1, 11.2, 11.3, 11.4, 11.5_
  
  - [ ] 27.4 Write unit tests for simplified display
    - Test simplified mode shows only translated text
    - Test simplified mode hides confidence scores
    - Test simplified mode hides language labels
    - Test simplified mode hides timestamps
    - Test simplified mode shows like and trash icons
    - Test full mode shows all details
    - Test text truncation for long translations
    - _Requirements: Sidebar UI Enhancement 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [ ] 28. Remove translation list backgrounds
  - [ ] 28.1 Update TranslationHistory styling
    - Remove background colors from translation list items
    - Add border styling for visual separation (border-transparent by default)
    - Implement hover state with border color change (hover:border-[#4c4f94])
    - Add transition-colors for smooth hover effect
    - Maintain spacing between items for visual hierarchy
    - Ensure items remain visually distinct from sidebar background
    - Test hover states work correctly without background colors
    - _Requirements: Sidebar UI Enhancement 12.1, 12.2, 12.3, 12.4_
  
  - [ ] 28.2 Write unit tests for background removal
    - Test translation items have no background color
    - Test translation items have transparent border by default
    - Test hover state applies border color
    - Test visual separation is maintained through spacing
    - _Requirements: Sidebar UI Enhancement 12.1, 12.2, 12.3, 12.4_

- [ ] 29. Add settings navigation to sidebar
  - [ ] 29.1 Create SettingsPage component
    - Implement full-screen layout with header
    - Add back button with ArrowLeft icon to navigate to main chat
    - Add settings title and content area
    - Implement placeholder for settings form (to be implemented later)
    - Style with color palette (#1b1f3b background, #4c4f94 borders)
    - Add max-width constraint for content (max-w-2xl)
    - _Requirements: Sidebar UI Enhancement 3.2, 3.4_
  
  - [ ] 29.2 Add settings route to App.tsx
    - Add /settings route to React Router configuration
    - Map route to SettingsPage component
    - Verify route navigation works correctly
    - _Requirements: Sidebar UI Enhancement 3.2, 3.4_
  
  - [ ] 29.3 Add settings button to ChatLayout sidebar
    - Add settings button as last item in sidebar navigation
    - Use Settings icon from lucide-react
    - Add "Settings" label text
    - Implement onClick handler to navigate to /settings
    - Style button to match search button (hover:bg-[#3b3d72])
    - Add border-top separator above settings button
    - Add aria-label for accessibility
    - Ensure visual distinction from translation history items
    - _Requirements: Sidebar UI Enhancement 3.1, 3.2, 3.3_
  
  - [ ] 29.4 Write unit tests for settings navigation
    - Test settings button exists in sidebar
    - Test settings button is last navigation item
    - Test clicking settings button navigates to /settings
    - Test SettingsPage renders correctly
    - Test back button navigates to main chat
    - Test settings button is visually distinct from translation items
    - _Requirements: Sidebar UI Enhancement 3.1, 3.2, 3.3, 3.4_

- [ ] 30. Final checkpoint - Sidebar UI enhancements complete
  - Verify TranslationDetailsModal opens from sidebar and search page
  - Test simplified display shows only translated text with icons
  - Verify translation list backgrounds are removed
  - Test settings navigation works correctly
  - Ensure all modal interactions work (keyboard, focus management)
  - Test responsive behavior on mobile and desktop
  - Ensure all tests pass, ask the user if questions arise

## Notes

- Tasks marked with `*` are optional property-based tests and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties with 100+ iterations
- Unit tests validate specific examples, edge cases, and integration points
- The implementation follows an offline-first approach with progressive enhancement
- All AWS services are configured to stay within Free Tier limits
