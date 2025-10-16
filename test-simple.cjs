#!/usr/bin/env node

const { execSync } = require('child_process');

// Simple test scenarios
const SIMPLE_SCENARIOS = [
  {
    name: 'Direct Access to Stylist Dashboard',
    grep: 'Direct access to stylist dashboard \\(unauthenticated\\)',
    description: 'Test that unauthenticated users are redirected from stylist dashboard'
  },
  {
    name: 'Direct Access to Client Dashboard',
    grep: 'Direct access to client dashboard \\(unauthenticated\\)',
    description: 'Test that unauthenticated users are redirected from client dashboard'
  },
  {
    name: 'Home Page Loads',
    grep: 'Home page loads correctly',
    description: 'Test that the home page loads without errors'
  },
  {
    name: 'Navigation Between Pages',
    grep: 'Navigation between public pages',
    description: 'Test navigation between public pages works'
  },
  {
    name: 'Authentication Buttons',
    grep: 'Authentication buttons are visible and clickable',
    description: 'Test that signup/login buttons are functional'
  },
  {
    name: 'Error Handling',
    grep: 'Error handling for invalid routes',
    description: 'Test that invalid routes are handled properly'
  },
  {
    name: 'Mobile Responsiveness',
    grep: 'Mobile responsiveness check',
    description: 'Test that the app works on mobile devices'
  }
];

function runSimpleTest(scenario, environment = 'local') {
  const url = environment === 'local' ? 'http://localhost:8083' : 'https://strandly-app.onrender.com';
  
  console.log(`\n🧪 Running: ${scenario.name}`);
  console.log(`📝 ${scenario.description}`);
  console.log(`🌐 Environment: ${environment} (${url})`);
  
  try {
    const command = `npx playwright test tests/simple-auth-tests.spec.ts --grep "${scenario.grep}" --headed --reporter=line`;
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

function runAllSimpleTests(environment = 'local') {
  console.log(`\n🚀 Running simple authentication tests on ${environment} environment`);
  console.log(`📊 Total scenarios: ${SIMPLE_SCENARIOS.length}\n`);
  
  const results = {
    passed: 0,
    failed: 0,
    details: []
  };
  
  SIMPLE_SCENARIOS.forEach((scenario, index) => {
    console.log(`\n${index + 1}/${SIMPLE_SCENARIOS.length}`);
    const result = runSimpleTest(scenario, environment);
    
    if (result.success) {
      results.passed++;
    } else {
      results.failed++;
    }
    
    results.details.push(result);
  });
  
  // Print summary
  console.log(`\n📊 SIMPLE TEST RESULTS SUMMARY`);
  console.log('===============================');
  console.log(`Total Scenarios: ${results.passed + results.failed}`);
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`📈 Success Rate: ${((results.passed / (results.passed + results.failed)) * 100).toFixed(2)}%`);
  
  if (results.failed > 0) {
    console.log(`\n❌ Failed Scenarios:`);
    results.details
      .filter(r => !r.success)
      .forEach(r => console.log(`   • ${r.scenario}: ${r.error}`));
  } else {
    console.log(`\n🎉 ALL SIMPLE TESTS PASSED!`);
    console.log(`   ✅ Basic authentication flow is working`);
    console.log(`   ✅ App is responsive and functional`);
  }
  
  return results;
}

function runSingleSimpleTest(scenarioName, environment = 'local') {
  const scenario = SIMPLE_SCENARIOS.find(s => 
    s.name.toLowerCase().includes(scenarioName.toLowerCase()) ||
    s.grep.toLowerCase().includes(scenarioName.toLowerCase())
  );
  
  if (!scenario) {
    console.error(`❌ Scenario not found: ${scenarioName}`);
    console.log(`Available scenarios:`);
    SIMPLE_SCENARIOS.forEach(s => console.log(`   • ${s.name}`));
    process.exit(1);
  }
  
  const result = runSimpleTest(scenario, environment);
  process.exit(result.success ? 0 : 1);
}

function main() {
  const environment = process.argv[2] || 'local';
  const scenarioName = process.argv[3];
  
  console.log('🔧 Setting up simple test environment...');
  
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
    runSingleSimpleTest(scenarioName, environment);
  } else {
    const results = runAllSimpleTests(environment);
    process.exit(results.failed > 0 ? 1 : 0);
  }
}

if (require.main === module) {
  main();
}

module.exports = { runSimpleTest, runAllSimpleTests, runSingleSimpleTest };
