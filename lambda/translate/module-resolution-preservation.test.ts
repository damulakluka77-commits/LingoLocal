/**
 * Preservation Property Tests - Other Lambda Builds
 * Property 2: Preservation - Other Lambda Builds
 * 
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4**
 * 
 * This test verifies that the fix for the translation Lambda does not break
 * other Lambda builds or deployments.
 */

import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

describe('Translation Lambda Fix - Preservation Tests', () => {
  describe('Property 2: Other Lambda Builds Preserved', () => {
    it('should verify cultural-analysis Lambda build configuration unchanged', () => {
      const culturalAnalysisDir = path.join(__dirname, '..', 'cultural-analysis');
      const tsconfigPath = path.join(culturalAnalysisDir, 'tsconfig.json');
      
      // Verify cultural-analysis Lambda still has its own tsconfig
      expect(fs.existsSync(tsconfigPath)).toBe(true);
      
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      
      // Verify cultural-analysis Lambda configuration is unchanged
      expect(tsconfig.compilerOptions.outDir).toBe('./dist');
      
      console.log('✓ cultural-analysis Lambda configuration preserved');
    });

    it('should verify history Lambda build configuration unchanged', () => {
      const historyDir = path.join(__dirname, '..', 'history');
      const tsconfigPath = path.join(historyDir, 'tsconfig.json');
      
      // Verify history Lambda still has its own tsconfig
      expect(fs.existsSync(tsconfigPath)).toBe(true);
      
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      
      // Verify history Lambda configuration is unchanged
      expect(tsconfig.compilerOptions.outDir).toBe('./dist');
      
      console.log('✓ history Lambda configuration preserved');
    });

    it('should verify cleanup Lambda build configuration unchanged', () => {
      const cleanupDir = path.join(__dirname, '..', 'cleanup');
      const tsconfigPath = path.join(cleanupDir, 'tsconfig.json');
      
      // Verify cleanup Lambda still has its own tsconfig
      expect(fs.existsSync(tsconfigPath)).toBe(true);
      
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      
      // Verify cleanup Lambda configuration is unchanged
      expect(tsconfig.compilerOptions.outDir).toBe('./dist');
      
      console.log('✓ cleanup Lambda configuration preserved');
    });

    it('should verify feedback Lambda build configuration unchanged', () => {
      const feedbackDir = path.join(__dirname, '..', 'feedback');
      const tsconfigPath = path.join(feedbackDir, 'tsconfig.json');
      
      // Verify feedback Lambda still has its own tsconfig
      expect(fs.existsSync(tsconfigPath)).toBe(true);
      
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      
      // Verify feedback Lambda configuration is unchanged
      expect(tsconfig.compilerOptions.outDir).toBe('./dist');
      
      console.log('✓ feedback Lambda configuration preserved');
    });

    it('should verify acknowledgment Lambda build configuration unchanged', () => {
      const acknowledgmentDir = path.join(__dirname, '..', 'acknowledgment');
      const tsconfigPath = path.join(acknowledgmentDir, 'tsconfig.json');
      
      // Verify acknowledgment Lambda still has its own tsconfig
      expect(fs.existsSync(tsconfigPath)).toBe(true);
      
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      
      // Verify acknowledgment Lambda configuration is unchanged (uses dist/ folder)
      expect(tsconfig.compilerOptions.outDir).toBe('./dist');
      
      console.log('✓ acknowledgment Lambda configuration preserved');
    });

    it('should verify all Lambda directories have proper structure', () => {
      const lambdaDir = path.join(__dirname, '..');
      const lambdas = ['cultural-analysis', 'history', 'cleanup', 'feedback', 'acknowledgment', 'translate'];
      
      for (const lambda of lambdas) {
        const lambdaPath = path.join(lambdaDir, lambda);
        const indexPath = path.join(lambdaPath, 'index.ts');
        const tsconfigPath = path.join(lambdaPath, 'tsconfig.json');
        
        // Verify each Lambda has index.ts and tsconfig.json
        expect(fs.existsSync(indexPath)).toBe(true);
        expect(fs.existsSync(tsconfigPath)).toBe(true);
        
        console.log(`✓ ${lambda} Lambda structure preserved`);
      }
    });

    it('should verify build script still references all Lambdas', () => {
      const buildScriptPath = path.join(__dirname, '..', '..', 'build-lambdas.sh');
      
      // Verify build script exists
      expect(fs.existsSync(buildScriptPath)).toBe(true);
      
      const buildScript = fs.readFileSync(buildScriptPath, 'utf8');
      
      // Verify all Lambdas are still referenced in build script
      expect(buildScript).toContain('cultural-analysis');
      expect(buildScript).toContain('translate');
      expect(buildScript).toContain('history');
      expect(buildScript).toContain('cleanup');
      expect(buildScript).toContain('feedback');
      expect(buildScript).toContain('acknowledgment');
      
      console.log('✓ Build script references all 6 Lambdas');
    });

    it('should verify CDK stack configuration for other Lambdas unchanged', () => {
      const cdkStackPath = path.join(__dirname, '..', '..', 'infrastructure', 'lib', 'lingolocal-stack.ts');
      
      // Verify CDK stack file exists
      expect(fs.existsSync(cdkStackPath)).toBe(true);
      
      const cdkStack = fs.readFileSync(cdkStackPath, 'utf8');
      
      // Verify other Lambda configurations are still present
      expect(cdkStack).toContain('createCulturalAnalysisLambda');
      expect(cdkStack).toContain('createHistoryLambda');
      expect(cdkStack).toContain('createCleanupLambda');
      expect(cdkStack).toContain('createFeedbackLambda');
      expect(cdkStack).toContain('createAcknowledgmentLambda');
      
      console.log('✓ CDK stack preserves all Lambda configurations');
    });
  });

  describe('Property 2: Translation Lambda Fix Does Not Break Others', () => {
    it('should verify translation Lambda uses dist/ folder in CDK', () => {
      const cdkStackPath = path.join(__dirname, '..', '..', 'infrastructure', 'lib', 'lingolocal-stack.ts');
      const cdkStack = fs.readFileSync(cdkStackPath, 'utf8');
      
      // Verify translation Lambda now points to dist/ folder
      expect(cdkStack).toContain("lambda.Code.fromAsset('../lambda/translate/dist'");
      
      console.log('✓ Translation Lambda CDK configuration uses dist/ folder');
    });

    it('should verify translation Lambda has rootDir configuration', () => {
      const tsconfigPath = path.join(__dirname, 'tsconfig.json');
      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      
      // Verify translation Lambda has rootDir set to "." or ".."
      expect(['.', '..']).toContain(tsconfig.compilerOptions.rootDir);
      expect(tsconfig.compilerOptions.outDir).toBe('./dist');
      
      console.log('✓ Translation Lambda has correct rootDir configuration');
    });

    it('should verify no root-level compiled files in translation Lambda', () => {
      const rootIndexPath = path.join(__dirname, 'index.js');
      
      // Verify no root-level index.js exists
      expect(fs.existsSync(rootIndexPath)).toBe(false);
      
      console.log('✓ No root-level compiled files in translation Lambda');
    });
  });
});
