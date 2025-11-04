#!/usr/bin/env node

/**
 * Clerk Key Validation Script
 * 
 * Validates your Clerk publishable key configuration for the current environment.
 * Helps prevent using production keys on localhost.
 * 
 * Usage:
 *   node scripts/validate-clerk-key.js
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) {
    return {};
  }

  const content = readFileSync(filePath, 'utf-8');
  const env = {};

  content.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        env[key.trim()] = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
      }
    }
  });

  return env;
}

function validateKeyFormat(key) {
  if (!key) {
    return { valid: false, type: 'missing', error: 'Clerk publishable key is missing' };
  }

  if (key.startsWith('pk_live_')) {
    return { valid: true, type: 'production' };
  }

  if (key.startsWith('pk_test_')) {
    return { valid: true, type: 'test' };
  }

  return {
    valid: false,
    type: 'invalid',
    error: 'Invalid key format. Must start with pk_test_ or pk_live_',
  };
}

function detectEnvironment() {
  // Check if we're in a build/CI environment
  if (process.env.CI || process.env.NODE_ENV === 'production') {
    return 'production';
  }

  // Default to localhost for development
  return 'localhost';
}

function validateConfiguration() {
  console.log('🔍 Validating Clerk Key Configuration...\n');

  // Load environment files (priority: .env.local > .env)
  const envLocal = loadEnvFile(resolve(projectRoot, '.env.local'));
  const env = loadEnvFile(resolve(projectRoot, '.env'));
  
  // Check vite.config.ts default
  const viteConfigPath = resolve(projectRoot, 'vite.config.ts');
  let viteConfigDefault = null;
  if (existsSync(viteConfigPath)) {
    const viteConfig = readFileSync(viteConfigPath, 'utf-8');
    const match = viteConfig.match(/pk_(live|test)_[^'"]+/);
    if (match) {
      viteConfigDefault = match[0];
    }
  }

  // Determine which key is being used (env.local has highest priority)
  const key = envLocal.VITE_CLERK_PUBLISHABLE_KEY || 
              env.VITE_CLERK_PUBLISHABLE_KEY || 
              viteConfigDefault;

  const environment = detectEnvironment();
  const validation = validateKeyFormat(key);

  console.log('📋 Configuration:');
  console.log(`   Environment: ${environment}`);
  console.log(`   Key Type: ${validation.type}`);
  console.log(`   Key Source: ${envLocal.VITE_CLERK_PUBLISHABLE_KEY ? '.env.local' : env.VITE_CLERK_PUBLISHABLE_KEY ? '.env' : 'vite.config.ts (default)'}`);
  console.log(`   Key Preview: ${key ? `${key.substring(0, 20)}...` : 'Not set'}`);
  console.log('');

  if (!validation.valid) {
    console.error('❌ Configuration Error:');
    console.error(`   ${validation.error}`);
    console.error('');
    console.error('💡 Solution:');
    console.error('   1. Get your Clerk key from https://dashboard.clerk.com');
    console.error('   2. Create .env.local with: VITE_CLERK_PUBLISHABLE_KEY=pk_test_...');
    process.exit(1);
  }

  // Check compatibility
  if (validation.type === 'production' && environment === 'localhost') {
    console.error('❌ Incompatible Configuration!');
    console.error('   Production keys (pk_live_...) do not work on localhost.');
    console.error('   They only work on production domains (strandlyeu.com).');
    console.error('');
    console.error('💡 Solution:');
    console.error('   1. Go to https://dashboard.clerk.com');
    console.error('   2. Select your DEVELOPMENT application (not Production)');
    console.error('   3. Navigate to API Keys');
    console.error('   4. Copy the Publishable Key (starts with pk_test_...)');
    console.error('   5. Update .env.local:');
    console.error('      VITE_CLERK_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE');
    console.error('   6. Restart your dev server');
    console.error('');
    process.exit(1);
  }

  if (validation.type === 'test' && environment === 'production') {
    console.warn('⚠️  Warning: Using test key in production environment.');
    console.warn('   You should use a production key (pk_live_...) for production.');
    console.warn('');
  }

  if (validation.type === 'test' && environment === 'localhost') {
    console.log('✅ Configuration is valid!');
    console.log('   Test key is properly configured for localhost development.');
    console.log('');
  }

  if (validation.type === 'production' && environment === 'production') {
    console.log('✅ Configuration is valid!');
    console.log('   Production key is properly configured for production deployment.');
    console.log('');
  }

  console.log('✅ Validation passed!');
  process.exit(0);
}

validateConfiguration();



