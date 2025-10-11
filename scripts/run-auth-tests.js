#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Running Authentication Tests...\n');

// Test configuration
const tests = [
  {
    name: 'Client Authentication Tests',
    command: 'npm run test:run src/tests/auth/ClientAuth.test.tsx',
    description: 'Tests client authentication flow and context'
  },
  {
    name: 'Stylist Authentication Tests',
    command: 'npm run test:run src/tests/auth/StylistAuth.test.tsx',
    description: 'Tests stylist authentication flow and context'
  },
  {
    name: 'Route Guards Tests',
    command: 'npm run test:run src/tests/auth/RouteGuards.test.tsx',
    description: 'Tests route protection and navigation'
  },
  {
    name: 'Integration Tests',
    command: 'npm run test:run src/tests/auth/Integration.test.tsx',
    description: 'Tests complete authentication integration'
  },
  {
    name: 'Clerk-Directus Integration Tests',
    command: 'npm run test:run src/tests/auth/ClerkDirectusIntegration.test.tsx',
    description: 'Tests Clerk and Directus API integration'
  }
];

// Results tracking
const results = {
  passed: 0,
  failed: 0,
  total: tests.length,
  details: []
};

// Run each test
tests.forEach((test, index) => {
  console.log(`\n${index + 1}. ${test.name}`);
  console.log(`   ${test.description}`);
  console.log('   Running...');
  
  try {
    const output = execSync(test.command, { 
      encoding: 'utf8',
      stdio: 'pipe'
    });
    
    console.log('   ✅ PASSED');
    results.passed++;
    results.details.push({
      name: test.name,
      status: 'PASSED',
      output: output
    });
  } catch (error) {
    console.log('   ❌ FAILED');
    console.log(`   Error: ${error.message}`);
    results.failed++;
    results.details.push({
      name: test.name,
      status: 'FAILED',
      error: error.message
    });
  }
});

// Summary
console.log('\n' + '='.repeat(60));
console.log('📊 TEST SUMMARY');
console.log('='.repeat(60));
console.log(`Total Tests: ${results.total}`);
console.log(`✅ Passed: ${results.passed}`);
console.log(`❌ Failed: ${results.failed}`);
console.log(`Success Rate: ${Math.round((results.passed / results.total) * 100)}%`);

// Detailed results
if (results.failed > 0) {
  console.log('\n❌ FAILED TESTS:');
  results.details
    .filter(detail => detail.status === 'FAILED')
    .forEach(detail => {
      console.log(`\n- ${detail.name}`);
      console.log(`  Error: ${detail.error}`);
    });
}

// Exit with appropriate code
if (results.failed > 0) {
  console.log('\n🚨 Some tests failed. Please check the output above.');
  process.exit(1);
} else {
  console.log('\n🎉 All authentication tests passed!');
  process.exit(0);
}
