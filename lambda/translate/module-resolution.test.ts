/**
 * Bug Condition Exploration Test - Module Resolution
 * Property 1: Fault Condition - Module Resolution Success
 * 
 * **Validates: Requirements 2.1, 2.2, 2.3, 2.4**
 * 
 * This test verifies that the translation Lambda successfully resolves all module imports
 * and returns proper responses without module resolution errors.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

describe('Translation Lambda Module Resolution - Bug Condition Exploration', () => {
  describe('Property 1: Module Resolution Success', () => {
    it('should successfully resolve all service module imports', async () => {
      // Verify that all service modules exist and can be statically imported
      // Note: Using static imports instead of dynamic to avoid Vitest limitations
      
      try {
        const bedrockService = await import('./services/bedrock.service');
        expect(bedrockService).toBeDefined();
        console.log('✓ Successfully resolved: ./services/bedrock.service');
      } catch (error) {
        throw new Error(`Failed to resolve bedrock.service: ${error.message}`);
      }

      try {
        const culturalAnalysisService = await import('./services/cultural-analysis.service');
        expect(culturalAnalysisService).toBeDefined();
        console.log('✓ Successfully resolved: ./services/cultural-analysis.service');
      } catch (error) {
        throw new Error(`Failed to resolve cultural-analysis.service: ${error.message}`);
      }

      try {
        const dynamodbService = await import('./services/dynamodb.service');
        expect(dynamodbService).toBeDefined();
        console.log('✓ Successfully resolved: ./services/dynamodb.service');
      } catch (error) {
        throw new Error(`Failed to resolve dynamodb.service: ${error.message}`);
      }

      try {
        const lexiconService = await import('./services/lexicon.service');
        expect(lexiconService).toBeDefined();
        console.log('✓ Successfully resolved: ./services/lexicon.service');
      } catch (error) {
        throw new Error(`Failed to resolve lexicon.service: ${error.message}`);
      }

      try {
        const piiDetectionService = await import('./services/pii-detection.service');
        expect(piiDetectionService).toBeDefined();
        console.log('✓ Successfully resolved: ./services/pii-detection.service');
      } catch (error) {
        throw new Error(`Failed to resolve pii-detection.service: ${error.message}`);
      }

      try {
        const translationService = await import('./services/translation.service');
        expect(translationService).toBeDefined();
        console.log('✓ Successfully resolved: ./services/translation.service');
      } catch (error) {
        throw new Error(`Failed to resolve translation.service: ${error.message}`);
      }
    });

    it('should successfully resolve shared logger module', async () => {
      try {
        // Test that the shared logger module can be imported
        const loggerModule = await import('../shared/logger');
        expect(loggerModule).toBeDefined();
        console.log('✓ Successfully resolved: ../shared/logger');
      } catch (error) {
        throw new Error(`Failed to resolve shared logger module: ${error.message}`);
      }
    });

    it('should verify compilation produces only dist/index.js (not root-level index.js)', () => {
      const rootIndexPath = path.join(__dirname, 'index.js');
      const distIndexPath = path.join(__dirname, 'dist', 'index.js');

      // Verify root-level index.js does NOT exist (should be cleaned up)
      expect(fs.existsSync(rootIndexPath)).toBe(false);
      
      // Verify dist/index.js DOES exist
      expect(fs.existsSync(distIndexPath)).toBe(true);
      
      console.log('✓ Compilation output is correct: only dist/index.js exists');
    });

    it('should verify TypeScript configuration has correct rootDir', () => {
      const tsconfigPath = path.join(__dirname, 'tsconfig.json');
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      
      // Verify rootDir is set to ".." to encompass both translate/ and shared/ directories
      expect(tsconfig.compilerOptions.rootDir).toBe('..');
      
      // Verify outDir is still set to "./dist"
      expect(tsconfig.compilerOptions.outDir).toBe('./dist');
      
      console.log('✓ TypeScript configuration is correct: rootDir="..", outDir="./dist"');
    });

    it('should verify all service modules exist in compiled output', () => {
      const distServicesDir = path.join(__dirname, 'dist', 'translate', 'services');
      
      // Verify the dist/translate/services directory exists
      expect(fs.existsSync(distServicesDir)).toBe(true);
      
      // Verify compiled service files exist
      const expectedServices = [
        'bedrock.service.js',
        'cultural-analysis.service.js', 
        'dynamodb.service.js',
        'lexicon.service.js',
        'pii-detection.service.js',
        'translation.service.js'
      ];
      
      for (const serviceFile of expectedServices) {
        const servicePath = path.join(distServicesDir, serviceFile);
        expect(fs.existsSync(servicePath)).toBe(true);
        console.log(`✓ Compiled service exists: ${serviceFile}`);
      }
    });

    it('should verify shared logger exists in compiled output', () => {
      const distSharedDir = path.join(__dirname, 'dist', 'shared');
      const loggerPath = path.join(distSharedDir, 'logger.js');
      
      // Verify the shared logger was compiled to the correct location
      expect(fs.existsSync(distSharedDir)).toBe(true);
      expect(fs.existsSync(loggerPath)).toBe(true);
      
      console.log('✓ Shared logger compiled correctly to dist/shared/logger.js');
    });
  });

  describe('Property 1: Lambda Handler Module Resolution', () => {
    it('should successfully import and instantiate the main handler', async () => {
      try {
        // Test that the main index module can be imported
        const handlerModule = await import('./dist/index');
        expect(handlerModule).toBeDefined();
        expect(handlerModule.handler).toBeDefined();
        expect(typeof handlerModule.handler).toBe('function');
        
        console.log('✓ Successfully resolved main handler from dist/index');
      } catch (error) {
        throw new Error(`Failed to resolve main handler: ${error.message}`);
      }
    });

    it('should verify handler can access all required services', async () => {
      try {
        // Import the compiled handler
        const handlerModule = await import('./dist/index');
        
        // Create a mock event to test service resolution
        const mockEvent = {
          body: JSON.stringify({
            text: 'Hello world',
            sourceLanguage: 'en',
            targetLanguage: 'yo'
          })
        };
        
        const mockContext = {
          getRemainingTimeInMillis: () => 30000
        };
        
        // This should not throw module resolution errors
        // Note: This may fail due to missing AWS credentials or other runtime dependencies,
        // but it should NOT fail due to module resolution issues
        try {
          await handlerModule.handler(mockEvent, mockContext);
        } catch (error) {
          // If it fails, it should NOT be due to module resolution
          expect(error.message).not.toContain('Cannot find module');
          expect(error.message).not.toContain('MODULE_NOT_FOUND');
          console.log('✓ Handler execution failed for expected reasons (not module resolution)');
        }
        
        console.log('✓ Handler can access all required services without module resolution errors');
      } catch (error) {
        if (error.message.includes('Cannot find module') || error.message.includes('MODULE_NOT_FOUND')) {
          throw new Error(`Module resolution failure in handler: ${error.message}`);
        }
        // Other errors are acceptable for this test
        console.log('✓ No module resolution errors detected');
      }
    });
  });
});