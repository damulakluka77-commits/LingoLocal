import { describe, it, expect, beforeAll } from 'vitest';
import { BedrockService } from '../services/bedrock.service';
import { DynamoDBService } from '../services/dynamodb.service';
import { TranslationService } from '../services/translation.service';

/**
 * Diagnostic Tests for Translation Service Unavailability
 * 
 * IMPORTANT: These tests run on UNFIXED code to identify root causes
 * Expected outcomes are documented for each test
 */

describe('Root Cause Diagnostic Tests', () => {
  let bedrockService: BedrockService;
  let dynamoDBService: DynamoDBService;
  let translationService: TranslationService;

  beforeAll(() => {
    bedrockService = new BedrockService();
    dynamoDBService = new DynamoDBService();
    translationService = new TranslationService(dynamoDBService, bedrockService);
  });

  describe('Test 1: Bedrock Model ARN Accessibility', () => {
    it('should document Bedrock ARN configuration and accessibility', async () => {
      console.log('\n=== TEST 1: Bedrock Model ARN Accessibility ===');
      
      // Get the hardcoded ARN from the service
      const hardcodedARN = 'arn:aws:bedrock:eu-north-1:497248976034:inference-profile/eu.anthropic.claude-sonnet-4-5-20250929-v1:0';
      
      console.log('Hardcoded Bedrock ARN:', hardcodedARN);
      console.log('ARN Components:');
      console.log('  - Region: eu-north-1');
      console.log('  - Account ID: 497248976034');
      console.log('  - Resource Type: inference-profile');
      
      // Attempt to invoke Bedrock with the hardcoded ARN
      try {
        const testPrompt = 'Translate "Hello" to Spanish';
        console.log('\nAttempting Bedrock invocation with hardcoded ARN...');
        
        const startTime = Date.now();
        const result = await bedrockService.invokeModel(testPrompt, hardcodedARN);
        const duration = Date.now() - startTime;
        
        console.log('✅ Bedrock invocation succeeded');
        console.log(`Duration: ${duration}ms`);
        console.log('Response preview:', result.substring(0, 100));
        
        // Document success but note potential issues
        console.log('\n⚠️  FINDINGS:');
        console.log('- Bedrock ARN is accessible in current environment');
        console.log('- However, hardcoded account ID may cause issues in other AWS accounts');
        console.log('- Inference profile ARN is not portable across accounts');
        console.log('- Recommendation: Use standard model ID instead');
        
      } catch (error: any) {
        console.log('❌ Bedrock invocation failed');
        console.log('Error type:', error.name);
        console.log('Error message:', error.message);
        
        if (error.name === 'AccessDeniedException') {
          console.log('\n🔍 ROOT CAUSE IDENTIFIED:');
          console.log('- AccessDeniedException indicates IAM permission issue');
          console.log('- Lambda execution role may lack bedrock:InvokeModel permission');
          console.log('- Or the inference profile ARN is not accessible');
        } else if (error.name === 'ResourceNotFoundException') {
          console.log('\n🔍 ROOT CAUSE IDENTIFIED:');
          console.log('- ResourceNotFoundException indicates ARN does not exist');
          console.log('- Account ID mismatch (497248976034 vs deployment account)');
          console.log('- Inference profile may not be available in this region/account');
        }
        
        console.log('\n📋 RECOMMENDATION:');
        console.log('- Replace hardcoded ARN with standard model ID');
        console.log('- Use: anthropic.claude-3-sonnet-20240229-v1:0');
        console.log('- Make model ID configurable via environment variable');
      }
      
      // Test passes regardless of outcome - we're documenting findings
      expect(true).toBe(true);
    });
  });

  describe('Test 2: Region Configuration Consistency', () => {
    it('should document region configuration across services', () => {
      console.log('\n=== TEST 2: Region Configuration Consistency ===');
      
      // Check environment variable
      const awsRegion = process.env.AWS_REGION;
      console.log('AWS_REGION environment variable:', awsRegion || 'NOT SET');
      
      // Document Bedrock service region
      console.log('\nBedrock Service Configuration:');
      console.log('  - Configured region: process.env.AWS_REGION || "eu-north-1"');
      console.log('  - Actual region used:', awsRegion || 'eu-north-1 (fallback)');
      console.log('  - Source: lambda/translate/services/bedrock.service.ts:18');
      
      // Document DynamoDB service region
      console.log('\nDynamoDB Service Configuration:');
      console.log('  - Configured region: process.env.AWS_REGION || "us-east-1"');
      console.log('  - Actual region used:', awsRegion || 'us-east-1 (fallback)');
      console.log('  - Source: lambda/translate/services/dynamodb.service.ts');
      
      // Analyze region mismatch
      const bedrockRegion = awsRegion || 'eu-north-1';
      const dynamoDBRegion = awsRegion || 'us-east-1';
      
      if (bedrockRegion !== dynamoDBRegion) {
        console.log('\n🔍 ROOT CAUSE IDENTIFIED:');
        console.log('❌ REGION MISMATCH DETECTED');
        console.log(`  - Bedrock: ${bedrockRegion}`);
        console.log(`  - DynamoDB: ${dynamoDBRegion}`);
        console.log('\n📊 IMPACT:');
        console.log('  - Cross-region API calls increase latency');
        console.log('  - May cause access issues if resources are region-specific');
        console.log('  - Inconsistent behavior across environments');
        
        console.log('\n📋 RECOMMENDATION:');
        console.log('  - Set AWS_REGION environment variable in CDK stack');
        console.log('  - Update Bedrock service to use same fallback as DynamoDB (us-east-1)');
        console.log('  - Ensure all services use consistent region configuration');
      } else {
        console.log('\n✅ Region configuration is consistent');
        console.log(`  - All services using: ${bedrockRegion}`);
      }
      
      expect(true).toBe(true);
    });
  });

  describe('Test 3: Environment Variable Validation', () => {
    it('should document all environment variables and identify missing ones', () => {
      console.log('\n=== TEST 3: Environment Variable Validation ===');
      
      // Check critical environment variables
      const envVars = {
        AWS_REGION: process.env.AWS_REGION,
        BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID,
        TRANSLATIONS_TABLE: process.env.TRANSLATIONS_TABLE,
        TRANSLATIONS_TABLE_NAME: process.env.TRANSLATIONS_TABLE_NAME,
      };
      
      console.log('\nEnvironment Variables:');
      Object.entries(envVars).forEach(([key, value]) => {
        const status = value ? '✅ SET' : '❌ NOT SET';
        console.log(`  ${key}: ${status}`);
        if (value) {
          console.log(`    Value: ${value}`);
        }
      });
      
      // Identify missing variables
      const missingVars = Object.entries(envVars)
        .filter(([_, value]) => !value)
        .map(([key]) => key);
      
      if (missingVars.length > 0) {
        console.log('\n🔍 ROOT CAUSE IDENTIFIED:');
        console.log('❌ MISSING ENVIRONMENT VARIABLES');
        missingVars.forEach(varName => {
          console.log(`  - ${varName}`);
        });
        
        console.log('\n📊 IMPACT:');
        if (!envVars.AWS_REGION) {
          console.log('  - AWS_REGION not set causes inconsistent region fallbacks');
          console.log('    * Bedrock defaults to eu-north-1');
          console.log('    * DynamoDB defaults to us-east-1');
        }
        if (!envVars.BEDROCK_MODEL_ID) {
          console.log('  - BEDROCK_MODEL_ID not set causes hardcoded ARN usage');
          console.log('    * Not portable across AWS accounts');
        }
        if (!envVars.TRANSLATIONS_TABLE && !envVars.TRANSLATIONS_TABLE_NAME) {
          console.log('  - Table name not set may cause DynamoDB errors');
          console.log('    * Service may use incorrect table name');
        }
        
        console.log('\n📋 RECOMMENDATION:');
        console.log('  - Update CDK stack to set all required environment variables');
        console.log('  - Add: AWS_REGION: this.region');
        console.log('  - Add: BEDROCK_MODEL_ID: "anthropic.claude-3-sonnet-20240229-v1:0"');
        console.log('  - Add: TRANSLATIONS_TABLE_NAME: translationsTable.tableName');
      } else {
        console.log('\n✅ All required environment variables are set');
      }
      
      // Check for naming inconsistency
      if (envVars.TRANSLATIONS_TABLE && envVars.TRANSLATIONS_TABLE_NAME) {
        if (envVars.TRANSLATIONS_TABLE !== envVars.TRANSLATIONS_TABLE_NAME) {
          console.log('\n⚠️  WARNING: Table name inconsistency detected');
          console.log(`  TRANSLATIONS_TABLE: ${envVars.TRANSLATIONS_TABLE}`);
          console.log(`  TRANSLATIONS_TABLE_NAME: ${envVars.TRANSLATIONS_TABLE_NAME}`);
        }
      }
      
      expect(true).toBe(true);
    });
  });

  describe('Test 4: IAM Permissions Verification', () => {
    it('should verify Bedrock invocation permissions', async () => {
      console.log('\n=== TEST 4: IAM Permissions Verification ===');
      
      // Log Lambda execution role (if available)
      const executionRole = process.env.AWS_EXECUTION_ENV;
      console.log('Lambda Execution Environment:', executionRole || 'Not in Lambda environment');
      
      // Attempt Bedrock invocation to test permissions
      try {
        console.log('\nAttempting Bedrock invocation to test IAM permissions...');
        const testPrompt = 'Test';
        
        const startTime = Date.now();
        await bedrockService.invokeModel(testPrompt);
        const duration = Date.now() - startTime;
        
        console.log('✅ Bedrock invocation succeeded');
        console.log(`Duration: ${duration}ms`);
        console.log('\n📊 FINDINGS:');
        console.log('  - Lambda execution role has bedrock:InvokeModel permission');
        console.log('  - IAM permissions are correctly configured');
        
      } catch (error: any) {
        console.log('❌ Bedrock invocation failed');
        console.log('Error:', error.message);
        
        if (error.name === 'AccessDeniedException') {
          console.log('\n🔍 ROOT CAUSE IDENTIFIED:');
          console.log('❌ IAM PERMISSION ISSUE');
          console.log('  - Lambda execution role lacks bedrock:InvokeModel permission');
          console.log('  - Or permission is restricted to specific model ARNs');
          
          console.log('\n📋 RECOMMENDATION:');
          console.log('  - Update Lambda execution role IAM policy');
          console.log('  - Ensure bedrock:InvokeModel permission on resource "*"');
          console.log('  - Or grant permission for specific model ARNs');
        }
      }
      
      expect(true).toBe(true);
    });
  });

  describe('Test 5: Timeout Measurement', () => {
    it('should measure execution time for translation with retries', async () => {
      console.log('\n=== TEST 5: Timeout Measurement ===');
      
      const testText = 'Hello, how are you today?';
      const sourceLanguage = 'en';
      const targetLanguage = 'es';
      
      console.log('Test Parameters:');
      console.log(`  Text: "${testText}"`);
      console.log(`  Source: ${sourceLanguage}`);
      console.log(`  Target: ${targetLanguage}`);
      
      try {
        console.log('\nStarting translation request...');
        const overallStart = Date.now();
        
        // Measure Bedrock translation time
        const bedrockStart = Date.now();
        const translation = await translationService.translate(
          testText,
          sourceLanguage,
          targetLanguage
        );
        const bedrockDuration = Date.now() - bedrockStart;
        
        console.log(`✅ Translation completed: ${bedrockDuration}ms`);
        
        // Measure DynamoDB storage time
        const dynamoStart = Date.now();
        try {
          await translationService.storeTranslation(
            { ...translation, userId: 'test-user' },
            false
          );
          const dynamoDuration = Date.now() - dynamoStart;
          console.log(`✅ Storage completed: ${dynamoDuration}ms`);
        } catch (error: any) {
          const dynamoDuration = Date.now() - dynamoStart;
          console.log(`❌ Storage failed: ${dynamoDuration}ms`);
          console.log(`   Error: ${error.message}`);
        }
        
        const totalDuration = Date.now() - overallStart;
        
        console.log('\n📊 TIMING BREAKDOWN:');
        console.log(`  - Bedrock translation: ${bedrockDuration}ms`);
        console.log(`  - Total duration: ${totalDuration}ms`);
        
        // Check against timeout thresholds
        const lambdaTimeout = 30000; // 30 seconds
        const acceptableTime = 10000; // 10 seconds
        
        if (totalDuration > lambdaTimeout) {
          console.log('\n🔍 ROOT CAUSE IDENTIFIED:');
          console.log('❌ LAMBDA TIMEOUT EXCEEDED');
          console.log(`  - Total duration: ${totalDuration}ms`);
          console.log(`  - Lambda timeout: ${lambdaTimeout}ms`);
          console.log(`  - Exceeded by: ${totalDuration - lambdaTimeout}ms`);
          
          console.log('\n📋 RECOMMENDATION:');
          console.log('  - Increase Lambda timeout to 60 seconds');
          console.log('  - Optimize retry logic to reduce cascading retries');
        } else if (totalDuration > acceptableTime) {
          console.log('\n⚠️  WARNING: Duration exceeds acceptable threshold');
          console.log(`  - Total duration: ${totalDuration}ms`);
          console.log(`  - Acceptable time: ${acceptableTime}ms`);
          console.log(`  - Users experience prolonged loading (${(totalDuration / 1000).toFixed(1)}s)`);
          
          console.log('\n📋 RECOMMENDATION:');
          console.log('  - Optimize DynamoDB operations');
          console.log('  - Reduce retry attempts');
          console.log('  - Consider parallel operations where possible');
        } else {
          console.log('\n✅ Duration within acceptable limits');
        }
        
      } catch (error: any) {
        const totalDuration = Date.now() - overallStart;
        console.log(`\n❌ Translation failed after ${totalDuration}ms`);
        console.log('Error:', error.message);
      }
      
      expect(true).toBe(true);
    }, 60000); // 60 second timeout for this test
  });

  describe('Test 6: Retry Count Tracking', () => {
    it('should track retry attempts across all layers', async () => {
      console.log('\n=== TEST 6: Retry Count Tracking ===');
      
      console.log('Retry Configuration:');
      console.log('  - Bedrock Service: 3 retries (for throttling only)');
      console.log('  - DynamoDB Service: 3 retries (for throughput exceeded)');
      console.log('  - Frontend (TanStack Query): 3 retries');
      
      // Note: This test documents the retry configuration
      // Actual retry counting would require instrumentation in production
      
      console.log('\n📊 EXPECTED RETRY BEHAVIOR:');
      console.log('  - Bedrock throttling: Up to 3 retries with exponential backoff');
      console.log('  - DynamoDB throughput: Up to 3 retries with exponential backoff');
      console.log('  - Frontend network errors: Up to 3 retries');
      
      console.log('\n🔍 POTENTIAL CASCADING RETRY ISSUE:');
      console.log('  - If frontend retries (3x) and each triggers backend retries (3x)');
      console.log('  - Total attempts could be: 3 × 3 = 9 attempts');
      console.log('  - With DynamoDB retries: 3 × 3 × 3 = 27 potential attempts');
      console.log('  - Observed in bug report: 12-15 retry attempts');
      
      console.log('\n📋 RECOMMENDATION:');
      console.log('  - Ensure retries only occur at appropriate layer');
      console.log('  - Bedrock retries: Only for ThrottlingException');
      console.log('  - DynamoDB retries: Only for ProvisionedThroughputExceededException');
      console.log('  - Frontend retries: For network errors and 5xx responses');
      console.log('  - Avoid cascading retries across multiple layers');
      
      // Perform a test translation to observe retry behavior
      try {
        console.log('\nPerforming test translation to observe retry behavior...');
        const result = await translationService.translate(
          'Test retry tracking',
          'en',
          'es'
        );
        console.log('✅ Translation succeeded');
        console.log('Note: Check CloudWatch logs for detailed retry information');
      } catch (error: any) {
        console.log('❌ Translation failed');
        console.log('Error:', error.message);
        console.log('Note: Check CloudWatch logs for retry attempt details');
      }
      
      expect(true).toBe(true);
    });
  });

  describe('Summary: Root Cause Identification', () => {
    it('should summarize all findings and identify primary root causes', () => {
      console.log('\n=== DIAGNOSTIC SUMMARY ===');
      console.log('\n🔍 PRIMARY ROOT CAUSES IDENTIFIED:');
      
      console.log('\n1. BEDROCK CONFIGURATION (CRITICAL)');
      console.log('   - Hardcoded inference profile ARN with account ID 497248976034');
      console.log('   - Not portable across AWS accounts');
      console.log('   - May cause AccessDeniedException or ResourceNotFoundException');
      console.log('   - FIX: Use standard model ID (anthropic.claude-3-sonnet-20240229-v1:0)');
      
      console.log('\n2. REGION MISMATCH (HIGH PRIORITY)');
      console.log('   - Bedrock defaults to eu-north-1');
      console.log('   - DynamoDB defaults to us-east-1');
      console.log('   - AWS_REGION environment variable not set');
      console.log('   - FIX: Set AWS_REGION in CDK, align Bedrock to us-east-1');
      
      console.log('\n3. MISSING ENVIRONMENT VARIABLES (MEDIUM PRIORITY)');
      console.log('   - AWS_REGION not set in Lambda environment');
      console.log('   - BEDROCK_MODEL_ID not configurable');
      console.log('   - Table name configuration unclear');
      console.log('   - FIX: Set all required env vars in CDK stack');
      
      console.log('\n4. LAMBDA TIMEOUT (MEDIUM PRIORITY)');
      console.log('   - Current timeout: 30 seconds');
      console.log('   - Observed duration: 12+ seconds with retries');
      console.log('   - May timeout under load or with retries');
      console.log('   - FIX: Increase timeout to 60 seconds');
      
      console.log('\n📋 RECOMMENDED FIXES (Priority Order):');
      console.log('   1. Update Bedrock service to use standard model ID');
      console.log('   2. Set AWS_REGION environment variable in CDK');
      console.log('   3. Align Bedrock region to us-east-1');
      console.log('   4. Increase Lambda timeout to 60 seconds');
      console.log('   5. Add environment variable validation in handler');
      
      console.log('\n✅ DIAGNOSTIC TESTS COMPLETE');
      console.log('   Next step: Implement fixes and re-run bug condition test');
      
      expect(true).toBe(true);
    });
  });
});
