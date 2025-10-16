#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');

// Critical test scenarios that must pass
const CRITICAL_SCENARIOS = [
  {
    name: 'User Type Switching',
    description: 'Client tries to access stylist dashboard',
    priority: 'HIGH',
    test: 'Client tries to access stylist dashboard'
  },
  {
    name: 'Authentication Flow',
    description: 'Complete signup and login process',
    priority: 'HIGH',
    test: 'Complete signup and login process'
  },
  {
    name: 'Session Management',
    description: 'Session expiry and token refresh',
    priority: 'HIGH',
    test: 'Session expires while using app'
  },
  {
    name: 'Error Handling',
    description: 'API errors and network failures',
    priority: 'HIGH',
    test: 'Directus API returns 500 error during signup'
  },
  {
    name: 'Route Protection',
    description: 'Protected routes redirect properly',
    priority: 'HIGH',
    test: 'Direct access to protected routes (unauthenticated)'
  }
];

// Test execution function
function runCriticalTests(environment = 'local') {
  const url = environment === 'local' ? 'http://localhost:8083' : 'https://strandly-app.onrender.com';
  
  console.log(`\n🚨 Running CRITICAL authentication tests on ${environment} environment`);
  console.log(`🌐 Testing against: ${url}`);
  console.log(`📊 Total critical scenarios: ${CRITICAL_SCENARIOS.length}\n`);
  
  const results = {
    passed: 0,
    failed: 0,
    details: []
  };
  
  CRITICAL_SCENARIOS.forEach((scenario, index) => {
    console.log(`\n${index + 1}. 🧪 ${scenario.name}`);
    console.log(`   📝 ${scenario.description}`);
    console.log(`   ⚡ Priority: ${scenario.priority}`);
    
    try {
      const command = `npx playwright test tests/auth-edge-cases.spec.ts --grep "${scenario.test}" --headed --reporter=line`;
      const env = { ...process.env, TEST_URL: url };
      
      execSync(command, { 
        stdio: 'inherit', 
        env,
        cwd: process.cwd(),
        timeout: 120000 // 2 minute timeout per test
      });
      
      console.log(`   ✅ PASSED`);
      results.passed++;
      results.details.push({
        name: scenario.name,
        status: 'PASSED',
        description: scenario.description
      });
      
    } catch (error) {
      console.log(`   ❌ FAILED: ${error.message}`);
      results.failed++;
      results.details.push({
        name: scenario.name,
        status: 'FAILED',
        description: scenario.description,
        error: error.message
      });
    }
  });
  
  return results;
}

// Generate critical test report
function generateCriticalReport(results, environment) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = `test-results/critical-test-report-${environment}-${timestamp}.json`;
  
  const report = {
    timestamp: new Date().toISOString(),
    environment,
    type: 'CRITICAL_AUTHENTICATION_TESTS',
    summary: {
      total: results.passed + results.failed,
      passed: results.passed,
      failed: results.failed,
      successRate: `${((results.passed / (results.passed + results.failed)) * 100).toFixed(2)}%`,
      criticalFailures: results.failed
    },
    scenarios: results.details,
    recommendations: results.failed > 0 ? [
      'Review failed test scenarios immediately',
      'Check authentication flow implementation',
      'Verify error handling mechanisms',
      'Test user type switching logic',
      'Validate route protection'
    ] : [
      'All critical authentication tests passed',
      'Authentication system is stable',
      'Ready for production deployment'
    ]
  };
  
  // Ensure test-results directory exists
  if (!fs.existsSync('test-results')) {
    fs.mkdirSync('test-results', { recursive: true });
  }
  
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  console.log(`\n📊 CRITICAL TEST RESULTS`);
  console.log('========================');
  console.log(`Environment: ${environment}`);
  console.log(`Total Critical Tests: ${report.summary.total}`);
  console.log(`✅ Passed: ${report.summary.passed}`);
  console.log(`❌ Failed: ${report.summary.failed}`);
  console.log(`📈 Success Rate: ${report.summary.successRate}`);
  
  if (results.failed > 0) {
    console.log(`\n🚨 CRITICAL FAILURES DETECTED:`);
    results.details
      .filter(s => s.status === 'FAILED')
      .forEach(s => {
        console.log(`   ❌ ${s.name}: ${s.error}`);
      });
    
    console.log(`\n🔧 IMMEDIATE ACTIONS REQUIRED:`);
    report.recommendations.forEach(rec => {
      console.log(`   • ${rec}`);
    });
  } else {
    console.log(`\n🎉 ALL CRITICAL TESTS PASSED!`);
    console.log(`   ✅ Authentication system is stable`);
    console.log(`   ✅ Ready for production deployment`);
  }
  
  console.log(`\n📄 Detailed report saved: ${reportPath}`);
  
  return {
    reportPath,
    success: results.failed === 0
  };
}

// Main execution
function main() {
  const environment = process.argv[2] || 'local';
  
  console.log('🔧 Setting up critical test environment...');
  
  // Check if server is running
  try {
    const url = environment === 'local' ? 'http://localhost:8083' : 'https://strandly-app.onrender.com';
    execSync(`curl -s ${url} > /dev/null`, { stdio: 'pipe' });
    console.log(`✅ Server is running: ${url}`);
  } catch (error) {
    console.error(`❌ Server is not running: ${environment === 'local' ? 'http://localhost:8083' : 'https://strandly-app.onrender.com'}`);
    console.error('Please start the development server or ensure Render deployment is accessible.');
    process.exit(1);
  }
  
  // Run critical tests
  const results = runCriticalTests(environment);
  
  // Generate report
  const report = generateCriticalReport(results, environment);
  
  // Exit with appropriate code
  process.exit(report.success ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = { runCriticalTests, generateCriticalReport };
