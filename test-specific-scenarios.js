#!/usr/bin/env node

const { execSync } = require('child_process');

// Specific test scenarios to run
const SPECIFIC_SCENARIOS = [
  {
    name: 'Client Access to Stylist Dashboard',
    grep: 'Client tries to access stylist dashboard',
    description: 'Test that clients are properly redirected when trying to access stylist dashboard'
  },
  {
    name: 'Stylist Access to Client Dashboard', 
    grep: 'Stylist tries to access client dashboard',
    description: 'Test that stylists can access client dashboard or are handled appropriately'
  },
  {
    name: 'User Type Switching Mid-Session',
    grep: 'User type switching mid-session',
    description: 'Test user type switching during active session'
  },
  {
    name: 'API 500 Error Handling',
    grep: 'Directus API returns 500 error during signup',
    description: 'Test fallback behavior when Directus API returns 500 error'
  },
  {
    name: 'Session Expiry Handling',
    grep: 'Session expires while using app',
    description: 'Test behavior when session expires during app usage'
  },
  {
    name: 'Direct Access to Protected Routes',
    grep: 'Direct access to protected routes \\(unauthenticated\\)',
    description: 'Test that unauthenticated users are redirected from protected routes'
  },
  {
    name: 'Rapid Clicking During Signup',
    grep: 'Rapid clicking during signup',
    description: 'Test that rapid clicking during signup is handled gracefully'
  }
];

function runSpecificTest(scenario, environment = 'local') {
  const url = environment === 'local' ? 'http://localhost:8083' : 'https://strandly-app.onrender.com';
  
  console.log(`\n🧪 Running: ${scenario.name}`);
  console.log(`📝 ${scenario.description}`);
  console.log(`🌐 Environment: ${environment} (${url})`);
  
  try {
    const command = `npx playwright test tests/auth-edge-cases.spec.ts --grep "${scenario.grep}" --headed --reporter=line`;
    const env = { ...process.env, TEST_URL: url };
    
    execSync(command, { 
      stdio: 'inherit', 
      env,
      cwd: process.cwd(),
      timeout: 60000 // 1 minute timeout
    });
    
    console.log(`✅ ${scenario.name} - PASSED`);
    return { success: true, scenario: scenario.name };
    
  } catch (error) {
    console.log(`❌ ${scenario.name} - FAILED`);
    console.log(`   Error: ${error.message}`);
    return { success: false, scenario: scenario.name, error: error.message };
  }
}

function runAllSpecificTests(environment = 'local') {
  console.log(`\n🚀 Running specific authentication scenarios on ${environment} environment`);
  console.log(`📊 Total scenarios: ${SPECIFIC_SCENARIOS.length}\n`);
  
  const results = {
    passed: 0,
    failed: 0,
    details: []
  };
  
  SPECIFIC_SCENARIOS.forEach((scenario, index) => {
    console.log(`\n${index + 1}/${SPECIFIC_SCENARIOS.length}`);
    const result = runSpecificTest(scenario, environment);
    
    if (result.success) {
      results.passed++;
    } else {
      results.failed++;
    }
    
    results.details.push(result);
  });
  
  // Print summary
  console.log(`\n📊 TEST RESULTS SUMMARY`);
  console.log('========================');
  console.log(`Total Scenarios: ${results.passed + results.failed}`);
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`📈 Success Rate: ${((results.passed / (results.passed + results.failed)) * 100).toFixed(2)}%`);
  
  if (results.failed > 0) {
    console.log(`\n❌ Failed Scenarios:`);
    results.details
      .filter(r => !r.success)
      .forEach(r => console.log(`   • ${r.scenario}: ${r.error}`));
  }
  
  return results;
}

function runSingleScenario(scenarioName, environment = 'local') {
  const scenario = SPECIFIC_SCENARIOS.find(s => 
    s.name.toLowerCase().includes(scenarioName.toLowerCase()) ||
    s.grep.toLowerCase().includes(scenarioName.toLowerCase())
  );
  
  if (!scenario) {
    console.error(`❌ Scenario not found: ${scenarioName}`);
    console.log(`Available scenarios:`);
    SPECIFIC_SCENARIOS.forEach(s => console.log(`   • ${s.name}`));
    process.exit(1);
  }
  
  const result = runSpecificTest(scenario, environment);
  process.exit(result.success ? 0 : 1);
}

function main() {
  const environment = process.argv[2] || 'local';
  const scenarioName = process.argv[3];
  
  console.log('🔧 Setting up test environment...');
  
  // Check if server is running
  try {
    const url = environment === 'local' ? 'http://localhost:8083' : 'https://strandly-app.onrender.com';
    execSync(`curl -s ${url} > /dev/null`, { stdio: 'pipe' });
    console.log(`✅ Server is running: ${url}`);
  } catch (error) {
    console.error(`❌ Server is not running: ${environment === 'local' ? 'http://localhost:8083' : 'https://strandly-app.onrender.com'}`);
    process.exit(1);
  }
  
  if (scenarioName) {
    runSingleScenario(scenarioName, environment);
  } else {
    const results = runAllSpecificTests(environment);
    process.exit(results.failed > 0 ? 1 : 0);
  }
}

if (require.main === module) {
  main();
}

module.exports = { runSpecificTest, runAllSpecificTests, runSingleScenario };
