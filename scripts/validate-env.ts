#!/usr/bin/env node

/**
 * Environment Variable Validation Script
 * 
 * This script validates that all required environment variables are properly configured
 * for the LingoLocal frontend application.
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

interface ValidationResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Load environment variables from .env file
 */
function loadEnvFile(): Record<string, string> {
  const envPath = join(process.cwd(), '.env');
  
  if (!existsSync(envPath)) {
    return {};
  }

  const envContent = readFileSync(envPath, 'utf-8');
  const env: Record<string, string> = {};

  envContent.split('\n').forEach(line => {
    // Skip comments and empty lines
    if (line.trim().startsWith('#') || !line.trim()) {
      return;
    }

    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      env[key.trim()] = valueParts.join('=').trim();
    }
  });

  return env;
}

/**
 * Validate required environment variables
 */
function validateRequired(env: Record<string, string>): ValidationResult {
  const result: ValidationResult = {
    passed: true,
    errors: [],
    warnings: [],
  };

  const required = [
    { key: 'VITE_API_BASE_URL', description: 'API Gateway endpoint URL' },
  ];

  console.log(`${colors.blue}Required Variables:${colors.reset}`);
  console.log('-------------------');

  for (const { key, description } of required) {
    if (!env[key] || env[key].trim() === '') {
      console.log(`${colors.red}✗ ${key} is not set${colors.reset}`);
      console.log(`  ${description}`);
      result.errors.push(`${key} is required but not set`);
      result.passed = false;
    } else {
      console.log(`${colors.green}✓ ${key} is configured${colors.reset}`);
      
      // Validate URL format
      if (key.includes('URL') && !env[key].match(/^https?:\/\//)) {
        console.log(`${colors.yellow}  ⚠ Warning: ${key} should start with http:// or https://${colors.reset}`);
        result.warnings.push(`${key} should be a valid URL`);
      }
    }
  }

  return result;
}

/**
 * Validate optional environment variables
 */
function validateOptional(env: Record<string, string>): void {
  const optional = [
    { key: 'VITE_COGNITO_USER_POOL_ID', default: 'none' },
    { key: 'VITE_COGNITO_CLIENT_ID', default: 'none' },
    { key: 'VITE_COGNITO_REGION', default: 'us-east-1' },
    { key: 'VITE_ENABLE_OFFLINE_MODE', default: 'true' },
    { key: 'VITE_ENABLE_PWA', default: 'true' },
    { key: 'VITE_ENABLE_SPEECH_INPUT', default: 'true' },
    { key: 'VITE_DEBUG_MODE', default: 'false' },
    { key: 'VITE_MOCK_API', default: 'false' },
  ];

  console.log('');
  console.log(`${colors.blue}Optional Variables:${colors.reset}`);
  console.log('-------------------');

  for (const { key, default: defaultValue } of optional) {
    if (!env[key] || env[key].trim() === '') {
      console.log(`${colors.yellow}⚠ ${key} not set (will use default: ${defaultValue})${colors.reset}`);
    } else {
      console.log(`${colors.green}✓ ${key} is configured: ${env[key]}${colors.reset}`);
    }
  }
}

/**
 * Main validation function
 */
function main(): void {
  console.log('');
  console.log('🔍 LingoLocal Environment Validation');
  console.log('====================================');
  console.log('');

  // Check if .env file exists
  const envPath = join(process.cwd(), '.env');
  if (!existsSync(envPath)) {
    console.log(`${colors.red}✗ .env file not found${colors.reset}`);
    console.log('  Please copy .env.example to .env and configure it');
    console.log('');
    console.log('  Run: cp .env.example .env');
    process.exit(1);
  }

  console.log(`${colors.green}✓ .env file exists${colors.reset}`);
  console.log('');

  // Load environment variables
  const env = loadEnvFile();

  // Validate required variables
  const requiredResult = validateRequired(env);

  // Validate optional variables
  validateOptional(env);

  // Summary
  console.log('');
  console.log('====================================');

  if (!requiredResult.passed) {
    console.log(`${colors.red}❌ Validation failed${colors.reset}`);
    console.log('');
    console.log('Errors:');
    requiredResult.errors.forEach(error => {
      console.log(`  - ${error}`);
    });
    console.log('');
    console.log('Please fix the errors above and run validation again.');
    process.exit(1);
  }

  if (requiredResult.warnings.length > 0) {
    console.log(`${colors.yellow}⚠ Validation passed with warnings${colors.reset}`);
    console.log('');
    console.log('Warnings:');
    requiredResult.warnings.forEach(warning => {
      console.log(`  - ${warning}`);
    });
  } else {
    console.log(`${colors.green}✅ All validations passed!${colors.reset}`);
  }

  console.log('');
  console.log('Next steps:');
  console.log('  1. Run "npm run dev" to start the development server');
  console.log('  2. Visit http://localhost:5173 in your browser');
  console.log('');
}

// Run validation
main();
