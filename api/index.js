#!/usr/bin/env node

/**
 * API Server Entry Point
 * 
 * This file starts the webhook server for local development.
 * In production, the webhook server should be deployed separately.
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Path to the server directory
const serverDir = resolve(__dirname, '../server');

console.log('🚀 Starting webhook server...');
console.log(`📁 Server directory: ${serverDir}`);

// Get npm executable
const npmExec = process.platform === 'win32' ? 'npm.cmd' : 'npm';

// Run the dev script from the server directory
const child = spawn(npmExec, ['run', 'dev'], {
  cwd: serverDir,
  stdio: 'inherit',
  shell: true
});

child.on('error', (error) => {
  console.error('❌ Failed to start server:', error);
  console.error('💡 Make sure dependencies are installed:');
  console.error(`   cd ${serverDir} && npm install`);
  process.exit(1);
});

child.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`❌ Server exited with code ${code}`);
    process.exit(code);
  }
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping webhook server...');
  child.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Stopping webhook server...');
  child.kill('SIGTERM');
  process.exit(0);
});

