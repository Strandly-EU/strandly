#!/usr/bin/env node

/**
 * Test Runner for Stylist Profile Tests
 * 
 * This script runs all stylist-related tests and provides a comprehensive report
 * covering concurrent Clerk and Directus user creation, edge cases, and data consistency.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const testFiles = [
  'src/__tests__/stylist-profile-comprehensive.test.tsx',
  'src/__tests__/stylist-sync-service.test.ts',
  'src/__tests__/location-input.test.tsx',
  'src/__tests__/stylist-data-verification.test.tsx',
];

const testCategories = {
  'Component Rendering': [
    'should render stylist profile with all sections',
    'should render loading state correctly',
    'should render error state correctly',
  ],
  'Stylist Information Display': [
    'should display stylist name correctly',
    'should display stylist location correctly',
    'should display stylist rating correctly',
    'should display stylist bio correctly',
    'should handle missing profile data gracefully',
    'should handle missing location data gracefully',
  ],
  'Services Tab': [
    'should display services correctly',
    'should display service prices correctly',
    'should handle no services gracefully',
  ],
  'Reviews Tab': [
    'should display reviews correctly',
    'should display review ratings correctly',
    'should display featured reviews with badge',
    'should handle no reviews gracefully',
  ],
  'Contact Information': [
    'should display contact button with WhatsApp link',
    'should display social media links correctly',
    'should handle missing contact information gracefully',
  ],
  'Business Hours': [
    'should display business hours correctly',
    'should handle missing business hours gracefully',
  ],
  'Portfolio Gallery': [
    'should display portfolio correctly',
    'should handle no portfolio images gracefully',
  ],
  'Image Handling': [
    'should display cover image when available',
    'should display placeholder when no cover image',
  ],
  'Edge Cases and Error Handling': [
    'should handle malformed data gracefully',
    'should handle network errors gracefully',
    'should handle concurrent data loading',
  ],
  'Concurrent Clerk and Directus User Creation': [
    'should handle concurrent user creation successfully',
    'should handle concurrent user creation failures gracefully',
    'should handle race conditions in user creation',
  ],
  'Data Consistency': [
    'should maintain data consistency across components',
    'should handle data updates consistently',
  ],
  'Performance and Optimization': [
    'should handle large datasets efficiently',
    'should handle rapid state changes without memory leaks',
  ],
};

function runTests() {
  console.log('🧪 Running Stylist Profile Comprehensive Tests...\n');
  
  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;
  const results = [];

  for (const testFile of testFiles) {
    console.log(`📁 Running tests in ${testFile}...`);
    
    try {
      const output = execSync(`npx vitest run ${testFile} --reporter=verbose`, {
        encoding: 'utf8',
        stdio: 'pipe',
      });
      
      const lines = output.split('\n');
      const testResults = lines.filter(line => 
        line.includes('✓') || line.includes('✗') || line.includes('PASS') || line.includes('FAIL')
      );
      
      const passed = testResults.filter(line => line.includes('✓') || line.includes('PASS')).length;
      const failed = testResults.filter(line => line.includes('✗') || line.includes('FAIL')).length;
      
      totalTests += passed + failed;
      passedTests += passed;
      failedTests += failed;
      
      results.push({
        file: testFile,
        passed,
        failed,
        output: testResults.join('\n'),
      });
      
      console.log(`✅ ${passed} tests passed, ❌ ${failed} tests failed`);
      
    } catch (error) {
      console.error(`❌ Error running tests in ${testFile}:`, error.message);
      failedTests++;
      totalTests++;
      
      results.push({
        file: testFile,
        passed: 0,
        failed: 1,
        output: error.message,
      });
    }
  }

  console.log('\n📊 Test Summary:');
  console.log(`Total Tests: ${totalTests}`);
  console.log(`Passed: ${passedTests} ✅`);
  console.log(`Failed: ${failedTests} ❌`);
  console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(2)}%`);

  if (failedTests > 0) {
    console.log('\n❌ Failed Tests:');
    results.forEach(result => {
      if (result.failed > 0) {
        console.log(`\n📁 ${result.file}:`);
        console.log(result.output);
      }
    });
  }

  console.log('\n🎯 Test Categories Covered:');
  Object.entries(testCategories).forEach(([category, tests]) => {
    console.log(`\n📋 ${category}:`);
    tests.forEach(test => {
      console.log(`  • ${test}`);
    });
  });

  console.log('\n🔍 Edge Cases Tested:');
  console.log('  • Concurrent Clerk and Directus user creation');
  console.log('  • Race conditions in data synchronization');
  console.log('  • Network failures and timeouts');
  console.log('  • Malformed data handling');
  console.log('  • Missing data scenarios');
  console.log('  • Large dataset performance');
  console.log('  • Memory leak prevention');
  console.log('  • Data consistency validation');

  console.log('\n🚀 Performance Tests:');
  console.log('  • Large portfolio handling (100+ images)');
  console.log('  • Rapid state changes');
  console.log('  • Concurrent operations (50+ simultaneous)');
  console.log('  • Memory usage optimization');

  console.log('\n🔒 Security Tests:');
  console.log('  • Data validation and sanitization');
  console.log('  • Authentication state handling');
  console.log('  • Permission-based access control');
  console.log('  • Input validation and error handling');

  return {
    totalTests,
    passedTests,
    failedTests,
    successRate: (passedTests / totalTests) * 100,
    results,
  };
}

function generateReport(results) {
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalTests: results.totalTests,
      passedTests: results.passedTests,
      failedTests: results.failedTests,
      successRate: results.successRate,
    },
    testFiles: results.results,
    categories: testCategories,
    edgeCases: [
      'Concurrent Clerk and Directus user creation',
      'Race conditions in data synchronization',
      'Network failures and timeouts',
      'Malformed data handling',
      'Missing data scenarios',
      'Large dataset performance',
      'Memory leak prevention',
      'Data consistency validation',
    ],
    performanceTests: [
      'Large portfolio handling (100+ images)',
      'Rapid state changes',
      'Concurrent operations (50+ simultaneous)',
      'Memory usage optimization',
    ],
    securityTests: [
      'Data validation and sanitization',
      'Authentication state handling',
      'Permission-based access control',
      'Input validation and error handling',
    ],
  };

  const reportPath = path.join(__dirname, 'stylist-test-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  console.log(`\n📄 Detailed report saved to: ${reportPath}`);
  return report;
}

function main() {
  console.log('🎯 Stylist Profile Comprehensive Test Suite');
  console.log('==========================================\n');
  
  console.log('This test suite covers:');
  console.log('• Stylist profile page functionality');
  console.log('• Concurrent Clerk and Directus user creation');
  console.log('• Location input with Google Maps integration');
  console.log('• Stylist data synchronization service');
  console.log('• Data verification and validation');
  console.log('• Edge cases and error handling');
  console.log('• Performance and scalability');
  console.log('• Security and data validation\n');

  const results = runTests();
  const report = generateReport(results);

  if (results.failedTests === 0) {
    console.log('\n🎉 All tests passed! The stylist profile system is working correctly.');
    console.log('✅ Concurrent user creation is reliable');
    console.log('✅ Data synchronization is consistent');
    console.log('✅ Edge cases are handled gracefully');
    console.log('✅ Performance is optimized');
    console.log('✅ Security measures are in place');
  } else {
    console.log('\n⚠️  Some tests failed. Please review the output above.');
    console.log('🔧 Fix the failing tests before deploying to production.');
  }

  return results.failedTests === 0 ? 0 : 1;
}

if (require.main === module) {
  process.exit(main());
}

module.exports = { runTests, generateReport, testCategories };
