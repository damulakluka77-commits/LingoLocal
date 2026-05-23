# Bug Condition Exploration Findings

## Test Execution Date
March 31, 2026

## Bug Confirmation
✅ **Bug Confirmed**: Translation requests fail or exceed acceptable time limits

## Counterexamples Found

### 1. Duration Exceeded (CRITICAL)
- **Observed**: 12,917ms
- **Expected**: <10,000ms (10 seconds)
- **Impact**: Users experience prolonged loading states

**Breakdown**:
- Bedrock translation: ~3 seconds
- DynamoDB operations: ~10 seconds (with retries)
- Total: 12.9 seconds

### 2. DynamoDB ResourceNotFoundException (CRITICAL)
```
ResourceNotFoundException: Requested resource not found
Table: lingolocal-translations
```

**Impact**: 
- Translation completes successfully
- Storage fails, causing 500 error
- Users see EmptyState instead of translation

### 3. Region Mismatch (HIGH PRIORITY)
**Bedrock Service**:
- Region: `eu-north-1` (fallback)
- Source: `lambda/translate/services/bedrock.service.ts:18`

**DynamoDB Service**:
- Region: `us-east-1` (fallback)
- Source: `lambda/translate/services/dynamodb.service.ts`

**Impact**: Cross-region latency and potential access issues

### 4. Hardcoded Bedrock ARN (HIGH PRIORITY)
```typescript
modelId = 'arn:aws:bedrock:eu-north-1:497248976034:inference-profile/eu.anthropic.claude-sonnet-4-5-20250929-v1:0'
```

**Issues**:
- Account ID `497248976034` may not match deployment account
- Inference profile may not be accessible
- Not configurable via environment variables
- May cause `AccessDeniedException` in production

### 5. Missing Environment Variables (MEDIUM PRIORITY)
- `AWS_REGION`: NOT SET (causes inconsistent fallbacks)
- `BEDROCK_MODEL_ID`: NOT SET (uses hardcoded ARN)
- `TRANSLATIONS_TABLE`: NOT SET
- `TRANSLATIONS_TABLE_NAME`: NOT SET

## Root Cause Analysis

### Primary Root Cause: Bedrock Configuration
1. **Hardcoded inference profile ARN**
   - Not portable across AWS accounts
   - May not be accessible from Lambda execution role
   - Should use standard model ID instead

2. **Region configuration**
   - Bedrock defaults to `eu-north-1`
   - Other services default to `us-east-1`
   - No AWS_REGION environment variable set

### Secondary Root Cause: Environment Variables
1. **Missing AWS_REGION**
   - CDK stack doesn't set this variable
   - Services use different fallback values
   - Causes region mismatch

2. **Missing BEDROCK_MODEL_ID**
   - Model ID is hardcoded
   - Cannot be configured without code changes

### Tertiary Root Cause: DynamoDB Configuration
1. **Table not found**
   - May not exist in test environment
   - May not exist in production
   - Causes storage failures after successful translation

## Recommended Fixes

### Fix 1: Update Bedrock Service (CRITICAL)
**File**: `lambda/translate/services/bedrock.service.ts`

**Changes**:
```typescript
// BEFORE
this.client = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || 'eu-north-1',
});

const modelId = 'arn:aws:bedrock:eu-north-1:497248976034:inference-profile/...';

// AFTER
this.client = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || 'us-east-1', // Match other services
});

const modelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0';
```

### Fix 2: Update CDK Stack (CRITICAL)
**File**: `infrastructure/lib/lingolocal-stack.ts`

**Changes**:
```typescript
// Add to Lambda environment
environment: {
  AWS_REGION: this.region,
  BEDROCK_MODEL_ID: 'anthropic.claude-3-sonnet-20240229-v1:0',
  TRANSLATIONS_TABLE_NAME: translationsTable.tableName,
}

// Increase timeout
timeout: cdk.Duration.seconds(60), // Was 30
```

### Fix 3: Add Environment Variable Validation (MEDIUM)
**File**: `lambda/translate/index.ts`

**Changes**:
```typescript
// At startup
if (!process.env.AWS_REGION) {
  console.warn('AWS_REGION not set, using fallback');
}
if (!process.env.TRANSLATIONS_TABLE_NAME) {
  console.warn('TRANSLATIONS_TABLE_NAME not set');
}
```

## Expected Behavior After Fix

1. **Duration**: <10 seconds for all translation requests
2. **Success Rate**: 100% for valid requests
3. **Error Messages**: Clear, actionable error messages (not EmptyState)
4. **Retry Count**: Maximum 3 retries at frontend level
5. **Region Consistency**: All services use same region

## Test Status

- ✅ Bug condition exploration test written
- ✅ Test executed on unfixed code
- ✅ Counterexamples documented
- ✅ Root cause identified
- ⏳ Awaiting fix implementation

## Next Steps

1. Implement Fix 1 (Bedrock service configuration)
2. Implement Fix 2 (CDK stack updates)
3. Implement Fix 3 (Environment variable validation)
4. Re-run bug condition exploration test
5. Verify test passes after fixes
6. Run preservation tests to ensure no regressions
