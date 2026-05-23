# Translation Service Unavailable Bugfix Design

## Overview

All translation requests are failing after 12-15 retry attempts, causing users to experience prolonged loading states (60+ seconds) followed by empty state displays. The investigation reveals multiple potential root causes in the Lambda/Bedrock integration chain: incorrect Bedrock model ARN configuration, missing environment variables, region mismatch between Lambda and Bedrock, cascading retry logic across multiple layers, and API Gateway timeout constraints. The fix will target the specific root cause identified through exploratory testing and ensure translation requests complete within 5-10 seconds with a maximum of 3 frontend retries.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when any translation request is submitted, regardless of language pair or text content
- **Property (P)**: The desired behavior when translation requests are made - successful completion within 5-10 seconds with translated text returned
- **Preservation**: Existing caching, offline queuing, rate limit handling, cultural analysis, and PII detection features that must remain unchanged
- **BedrockService**: The service in `lambda/translate/services/bedrock.service.ts` that invokes AWS Bedrock for AI-powered translation
- **TranslationService**: The service in `lambda/translate/services/translation.service.ts` that orchestrates translation workflow
- **Lambda Handler**: The function in `lambda/translate/index.ts` that processes API Gateway requests
- **Retry Layers**: Multiple retry mechanisms at frontend (3 retries), API client (3 retries with exponential backoff), and Bedrock service (3 retries for throttling)

## Bug Details

### Bug Condition

The bug manifests when any translation request is submitted through the frontend. The Lambda function either fails to invoke Bedrock successfully, encounters permission errors, experiences region/model configuration issues, or times out before completing the request. The cascading retry logic across multiple layers (frontend → API client → Bedrock service) results in 12-15 total retry attempts before ultimate failure.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type TranslationRequest
  OUTPUT: boolean
  
  RETURN input.text IS NOT EMPTY
         AND input.sourceLanguage IS VALID
         AND input.targetLanguage IS VALID
         AND translationResponse IS NULL OR ERROR
         AND totalRetryAttempts >= 12
END FUNCTION
```

### Examples

- User submits "Hello world" for translation from English to Spanish → LoadingSkeleton displays for 60+ seconds → EmptyState shown with no error message
- User submits "Bonjour" for translation from French to Yoruba → Multiple retry attempts logged in console (3 retries × 4-5 repetitions) → Request fails with no translation returned
- User submits any text in any language pair → Lambda logs show Bedrock invocation failures or timeout errors → Frontend receives no successful response
- Edge case: Very short text (1 character) → Same failure pattern occurs, indicating issue is not text-length dependent

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Translation response caching with 1-hour stale time must continue to work for successful translations
- Offline request queuing must continue to function when network connectivity is lost
- Rate limit error handling with separate queuing (not retrying) must remain unchanged
- Cultural context cards and sensitivity alerts must continue to be returned with translations
- PII detection, consent handling, and redaction logic must remain unchanged
- Translation storage in DynamoDB with 90-day TTL must continue to work correctly
- Frontend retry logic structure (useTranslation hook with TanStack Query) must remain intact

**Scope:**
All inputs that result in successful Bedrock invocations should be completely unaffected by this fix. This includes:
- Successful translation requests that complete within normal timeframes
- Cached translation responses that don't require Bedrock invocation
- Rate limit errors that are properly queued (not retried)
- Network errors that trigger offline queuing

## Hypothesized Root Cause

Based on the bug description and code analysis, the most likely issues are:

1. **Bedrock Model ARN Configuration**: The hardcoded model ARN in `bedrock.service.ts` may be incorrect or inaccessible
   - Current ARN: `arn:aws:bedrock:eu-north-1:497248976034:inference-profile/eu.anthropic.claude-sonnet-4-5-20250929-v1:0`
   - This is an inference profile ARN that may not be accessible from the Lambda execution role
   - The account ID (497248976034) may not match the deployment account
   - The model may not be available in the eu-north-1 region for this account

2. **Region Mismatch**: Lambda functions default to us-east-1 but Bedrock client is configured for eu-north-1
   - `dynamodb.service.ts`: `region: process.env.AWS_REGION || 'us-east-1'`
   - `bedrock.service.ts`: `region: process.env.AWS_REGION || 'eu-north-1'`
   - If AWS_REGION environment variable is not set, services use different regions
   - Cross-region Bedrock invocation may fail or have higher latency

3. **Missing Environment Variables**: Lambda environment variables may not be properly configured
   - `AWS_REGION` may not be set in Lambda environment (CDK stack doesn't explicitly set it)
   - `TRANSLATIONS_TABLE` vs `TRANSLATIONS_TABLE_NAME` inconsistency (CDK sets `TRANSLATIONS_TABLE`, code expects `TRANSLATIONS_TABLE_NAME`)
   - Missing environment variables cause services to use fallback values that may be incorrect

4. **IAM Permission Issues**: Lambda execution role may lack proper Bedrock permissions
   - Current policy: `bedrock:InvokeModel` on resource `*`
   - May need specific model ARN or inference profile permissions
   - Cross-region permissions may require additional configuration

5. **API Gateway Timeout**: 30-second Lambda timeout may be insufficient for Bedrock invocation with retries
   - Lambda timeout: 30 seconds
   - Bedrock service has 3 retries with exponential backoff (1s, 2s, 4s base delays)
   - Multiple retry layers compound the timeout issue
   - API Gateway has its own 29-second timeout limit

6. **Cascading Retry Logic**: Multiple retry layers create 12-15 total attempts
   - Frontend: 3 retries (TanStack Query)
   - API Client: 3 retries with exponential backoff
   - Bedrock Service: 3 retries for throttling
   - Total: 3 × 3 × 3 = 27 potential attempts (observed 12-15 suggests partial execution)

## Correctness Properties

Property 1: Bug Condition - Translation Requests Complete Successfully

_For any_ translation request where the text is valid, source and target languages are specified, and the Bedrock service is properly configured, the fixed Lambda function SHALL successfully invoke Bedrock, receive a translation response, and return it to the frontend within 5-10 seconds.

**Validates: Requirements 2.1, 2.2, 2.3**

Property 2: Preservation - Existing Features Remain Functional

_For any_ translation request that successfully completes, the fixed code SHALL continue to cache responses with 1-hour stale time, handle offline queuing, manage rate limits separately, return cultural cards and sensitivity alerts, detect and handle PII appropriately, and store translations in DynamoDB with 90-day TTL, preserving all existing functionality.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6**

## Fix Implementation

### Changes Required

Assuming our root cause analysis identifies the primary issue (to be confirmed through exploratory testing):

**File**: `lambda/translate/services/bedrock.service.ts`

**Function**: `constructor` and `invokeModel`

**Specific Changes**:
1. **Fix Bedrock Model ARN**: Replace hardcoded inference profile ARN with standard model ID
   - Change from: `arn:aws:bedrock:eu-north-1:497248976034:inference-profile/eu.anthropic.claude-sonnet-4-5-20250929-v1:0`
   - Change to: `anthropic.claude-3-sonnet-20240229-v1:0` (standard model ID)
   - Or use environment variable: `process.env.BEDROCK_MODEL_ID` with fallback

2. **Fix Region Configuration**: Ensure consistent region usage across all services
   - Update BedrockRuntimeClient to use same region as other services
   - Change from: `region: process.env.AWS_REGION || 'eu-north-1'`
   - Change to: `region: process.env.AWS_REGION || 'us-east-1'`

3. **Add Environment Variable Validation**: Validate required environment variables at Lambda startup
   - Add validation for `AWS_REGION` in Lambda handler
   - Log warning if environment variables are missing or using fallback values

**File**: `infrastructure/lib/lingolocal-stack.ts`

**Function**: `createTranslationLambda`

**Specific Changes**:
4. **Set AWS_REGION Environment Variable**: Explicitly set AWS_REGION in Lambda environment
   - Add to environment object: `AWS_REGION: this.region`
   - Ensures consistent region configuration across all services

5. **Fix Environment Variable Names**: Ensure consistency between CDK and Lambda code
   - Change `TRANSLATIONS_TABLE` to `TRANSLATIONS_TABLE_NAME` in CDK
   - Or update Lambda code to use `TRANSLATIONS_TABLE`

6. **Increase Lambda Timeout**: Increase timeout to accommodate Bedrock latency
   - Change from: `timeout: cdk.Duration.seconds(30)`
   - Change to: `timeout: cdk.Duration.seconds(60)`
   - Provides buffer for Bedrock invocation with retries

**File**: `lambda/translate/index.ts`

**Function**: `handler`

**Specific Changes**:
7. **Improve Error Logging**: Add detailed error logging for Bedrock failures
   - Log Bedrock client configuration (region, model ID)
   - Log IAM role ARN and permissions
   - Log full error stack trace and error code
   - Include request ID for CloudWatch correlation

8. **Add Timeout Handling**: Implement graceful timeout handling
   - Detect when Lambda is approaching timeout
   - Return partial response or clear error message
   - Avoid silent failures that result in EmptyState

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code to confirm the root cause, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis. If we refute, we will need to re-hypothesize.

**Test Plan**: Write tests that simulate translation requests and monitor Lambda execution, Bedrock invocation, and error responses. Run these tests on the UNFIXED code to observe failures and identify the specific root cause.

**Test Cases**:
1. **Bedrock Model ARN Test**: Attempt to invoke Bedrock with the current hardcoded ARN (will fail on unfixed code if ARN is inaccessible)
2. **Region Configuration Test**: Check if Lambda and Bedrock are using different regions (will show mismatch on unfixed code)
3. **Environment Variable Test**: Verify AWS_REGION and table name environment variables are set (will show missing variables on unfixed code)
4. **IAM Permission Test**: Attempt Bedrock invocation and check for permission errors (will fail on unfixed code if permissions are insufficient)
5. **Timeout Test**: Measure total execution time including retries (will exceed 30 seconds on unfixed code)
6. **Retry Count Test**: Count total retry attempts across all layers (will show 12-15 attempts on unfixed code)

**Expected Counterexamples**:
- Bedrock invocation fails with "AccessDeniedException" or "ResourceNotFoundException"
- Lambda logs show region mismatch between DynamoDB (us-east-1) and Bedrock (eu-north-1)
- Environment variables are undefined or using fallback values
- Lambda times out after 30 seconds with incomplete Bedrock invocation
- Console logs show 12-15 retry attempts (3 frontend × 4-5 backend repetitions)

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := translateText_fixed(input)
  ASSERT result.translatedText IS NOT NULL
  ASSERT result.timestamp - input.timestamp <= 10000 // 10 seconds
  ASSERT totalRetryAttempts <= 3 // Frontend only
END FOR
```

**Test Cases**:
1. **Basic Translation Test**: Submit "Hello world" English→Spanish, verify completion in <10 seconds
2. **Multiple Language Pairs Test**: Test various language combinations, verify all succeed
3. **Retry Count Test**: Verify maximum 3 retries at frontend level (no cascading)
4. **Timeout Test**: Verify Lambda completes within 60-second timeout
5. **Error Message Test**: If failure occurs, verify clear error message is returned (not EmptyState)

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold (successful translations), the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT translateText_original(input) = translateText_fixed(input)
  ASSERT caching_behavior_unchanged(input)
  ASSERT offline_queuing_unchanged(input)
  ASSERT rate_limit_handling_unchanged(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Observe behavior on UNFIXED code first for successful translations (if any exist), then write property-based tests capturing that behavior.

**Test Cases**:
1. **Caching Preservation**: Verify cached translations still return within milliseconds without Bedrock invocation
2. **Offline Queuing Preservation**: Verify offline requests are still queued when network is unavailable
3. **Rate Limit Preservation**: Verify rate limit errors are still handled separately (queued, not retried)
4. **Cultural Analysis Preservation**: Verify cultural cards and sensitivity alerts are still returned
5. **PII Detection Preservation**: Verify PII detection, consent, and redaction still work correctly
6. **DynamoDB Storage Preservation**: Verify translations are still stored with 90-day TTL

### Unit Tests

- Test Bedrock service with correct model ARN and region configuration
- Test Lambda handler with various translation requests
- Test environment variable validation and fallback logic
- Test error handling for Bedrock invocation failures
- Test timeout handling and graceful degradation

### Property-Based Tests

- Generate random translation requests with various text lengths and language pairs
- Verify all requests complete within 10 seconds (or fail with clear error)
- Generate random successful translations and verify caching behavior is preserved
- Test that retry count never exceeds 3 at frontend level
- Verify DynamoDB storage format and TTL are preserved across all translations

### Integration Tests

- Test full translation flow from frontend request to Lambda to Bedrock to response
- Test error propagation from Lambda to frontend with clear error messages
- Test that LoadingSkeleton is replaced with either translation result or error message (not EmptyState)
- Test CloudWatch logging includes sufficient detail for debugging
- Test that API Gateway timeout (29s) is not exceeded by Lambda execution
