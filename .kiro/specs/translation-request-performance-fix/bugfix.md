# Bugfix Requirements Document

## Introduction

The translation API endpoint responds quickly (within 5 seconds) when tested directly with curl, but translation requests through the frontend UI exhibit unreliable behavior with excessive delays or failures. The backend API is functioning correctly; the issue lies in the frontend request flow where multiple retry layers, rate limit queue processing overhead, and lack of timeout visibility create a poor user experience.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user submits a translation request through the UI THEN the system sometimes fails to provide a translation even after multiple retries

1.2 WHEN a user submits a translation request through the UI THEN the system sometimes takes much longer than 5 seconds (the actual API response time) to display results

1.3 WHEN a translation request is in progress THEN the system does not provide visibility into the 30-second timeout period, leaving users uncertain about request status

1.4 WHEN a translation request encounters a transient error THEN the system may retry up to 9 times (3 API client retries × 3 TanStack Query retries), causing excessive delays

1.5 WHEN a translation request is processed THEN the rate limit queue service adds processing overhead even when the request is not rate-limited

1.6 WHEN multiple identical translation requests are made THEN query deduplication may cause subsequent requests to wait for the first request, compounding delay issues

### Expected Behavior (Correct)

2.1 WHEN a user submits a translation request through the UI THEN the system SHALL reliably provide a translation within a reasonable timeframe (under 10 seconds for successful API responses)

2.2 WHEN a translation request is in progress THEN the system SHALL provide clear feedback about request status and remaining timeout duration

2.3 WHEN a translation request encounters a transient error THEN the system SHALL implement coordinated retry logic that avoids exponential retry multiplication across layers

2.4 WHEN a translation request is processed THEN the system SHALL minimize unnecessary processing overhead from the rate limit queue service for non-rate-limited requests

2.5 WHEN the API responds successfully within 5 seconds THEN the frontend SHALL display results to the user within 6-7 seconds total (including processing overhead)

2.6 WHEN a translation request times out or fails after reasonable retry attempts THEN the system SHALL provide clear error messaging to the user

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a translation request encounters a rate limit error (429) THEN the system SHALL CONTINUE TO queue the request and retry with exponential backoff

3.2 WHEN a user is offline THEN the system SHALL CONTINUE TO queue translation requests for later processing

3.3 WHEN identical translation requests are made THEN the system SHALL CONTINUE TO deduplicate requests and use cached results when available

3.4 WHEN a translation request is cancelled (component unmount or query key change) THEN the system SHALL CONTINUE TO abort the request properly

3.5 WHEN the API returns cultural cards and sensitivity alerts THEN the system SHALL CONTINUE TO display them correctly

3.6 WHEN PII is detected in translation requests THEN the system SHALL CONTINUE TO handle PII consent and detection properly
