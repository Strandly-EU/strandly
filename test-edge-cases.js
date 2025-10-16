#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Test configuration
const config = {
  baseUrl: 'http://localhost:8083',
  renderUrl: 'https://strandly-app.onrender.com',
  testResultsDir: 'test-results',
  screenshotsDir: 'test-results/screenshots',
  reportsDir: 'test-results/reports'
};

// Create directories
function createDirectories() {
  const dirs = [config.testResultsDir, config.screenshotsDir, config.reportsDir];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`📁 Created directory: ${dir}`);
    }
  });
}

// Check if server is running
function checkServerRunning(url) {
  try {
    const { execSync } = require('child_process');
    execSync(`curl -s ${url} > /dev/null`, { stdio: 'pipe' });
    return true;
  } catch (error) {
    return false;
  }
}

// Run specific test scenarios
function runTestScenario(scenario, environment = 'local') {
  const url = environment === 'local' ? config.baseUrl : config.renderUrl;
  const envVar = environment === 'local' ? 'LOCAL' : 'RENDER';
  
  console.log(`\n🧪 Running ${scenario} tests on ${environment} environment (${url})`);
  
  try {
    const command = `npx playwright test tests/auth-edge-cases.spec.ts --grep "${scenario}" --headed --reporter=html,line`;
    const env = { ...process.env, [`TEST_${envVar}_URL`]: url };
    
    execSync(command, { 
      stdio: 'inherit', 
      env,
      cwd: process.cwd()
    });
    
    console.log(`✅ ${scenario} tests completed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ ${scenario} tests failed:`, error.message);
    return false;
  }
}

// Run all edge case tests
function runAllEdgeCaseTests(environment = 'local') {
  const scenarios = [
    'User Type Switching',
    'Network Failures',
    'Session Expiry',
    'Incomplete Onboarding',
    'Race Conditions',
    'Deep Link'
  ];
  
  console.log(`\n🚀 Starting comprehensive edge case testing on ${environment} environment`);
  console.log(`📊 Testing ${scenarios.length} scenario categories`);
  
  const results = {
    passed: 0,
    failed: 0,
    scenarios: []
  };
  
  scenarios.forEach(scenario => {
    const success = runTestScenario(scenario, environment);
    if (success) {
      results.passed++;
      results.scenarios.push({ name: scenario, status: 'PASSED' });
    } else {
      results.failed++;
      results.scenarios.push({ name: scenario, status: 'FAILED' });
    }
  });
  
  return results;
}

// Generate test report
function generateTestReport(results, environment) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(config.reportsDir, `edge-case-test-report-${environment}-${timestamp}.json`);
  
  const report = {
    timestamp: new Date().toISOString(),
    environment,
    summary: {
      total: results.passed + results.failed,
      passed: results.passed,
      failed: results.failed,
      successRate: `${((results.passed / (results.passed + results.failed)) * 100).toFixed(2)}%`
    },
    scenarios: results.scenarios,
    config: {
      baseUrl: environment === 'local' ? config.baseUrl : config.renderUrl,
      testResultsDir: config.testResultsDir
    }
  };
  
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`📊 Test report saved: ${reportPath}`);
  
  // Print summary
  console.log('\n📈 TEST RESULTS SUMMARY');
  console.log('========================');
  console.log(`Environment: ${environment}`);
  console.log(`Total Scenarios: ${report.summary.total}`);
  console.log(`Passed: ${report.summary.passed}`);
  console.log(`Failed: ${report.summary.failed}`);
  console.log(`Success Rate: ${report.summary.successRate}`);
  
  if (results.failed > 0) {
    console.log('\n❌ Failed Scenarios:');
    results.scenarios
      .filter(s => s.status === 'FAILED')
      .forEach(s => console.log(`  - ${s.name}`));
  }
  
  return reportPath;
}

// Main execution function
async function main() {
  console.log('🔧 Setting up test environment...');
  createDirectories();
  
  // Check if local server is running
  const localServerRunning = checkServerRunning(config.baseUrl);
  const renderServerRunning = checkServerRunning(config.renderUrl);
  
  console.log(`\n🌐 Server Status:`);
  console.log(`  Local (${config.baseUrl}): ${localServerRunning ? '✅ Running' : '❌ Not running'}`);
  console.log(`  Render (${config.renderUrl}): ${renderServerRunning ? '✅ Running' : '❌ Not running'}`);
  
  if (!localServerRunning && !renderServerRunning) {
    console.error('❌ No servers are running. Please start the development server or ensure Render deployment is accessible.');
    process.exit(1);
  }
  
  // Determine which environment to test
  const environment = process.argv[2] || (localServerRunning ? 'local' : 'render');
  const specificScenario = process.argv[3];
  
  if (specificScenario) {
    console.log(`\n🎯 Running specific scenario: ${specificScenario}`);
    const success = runTestScenario(specificScenario, environment);
    process.exit(success ? 0 : 1);
  } else {
    console.log(`\n🎯 Running all edge case tests on ${environment} environment`);
    const results = runAllEdgeCaseTests(environment);
    const reportPath = generateTestReport(results, environment);
    
    // Open report in browser if on local environment
    if (environment === 'local' && process.platform !== 'win32') {
      try {
        execSync(`open ${reportPath}`, { stdio: 'pipe' });
        console.log('📊 Test report opened in browser');
      } catch (error) {
        console.log('📊 Test report saved, open manually:', reportPath);
      }
    }
    
    process.exit(results.failed > 0 ? 1 : 0);
  }
}

// Handle command line arguments
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Test execution failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runTestScenario,
  runAllEdgeCaseTests,
  generateTestReport,
  checkServerRunning
};
