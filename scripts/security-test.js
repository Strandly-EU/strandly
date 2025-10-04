#!/usr/bin/env node

/**
 * Security Testing Script for Strandly Application
 * Tests authentication, authorization, rate limiting, and security features
 */

const https = require('https');
const http = require('http');

// Configuration
const config = {
  apiBaseUrl: process.env.API_BASE_URL || 'https://your-secure-api.com',
  testUserToken: process.env.TEST_USER_TOKEN || 'test-token',
  testAdminToken: process.env.TEST_ADMIN_TOKEN || 'admin-token',
  testClientToken: process.env.TEST_CLIENT_TOKEN || 'client-token',
};

// Test results
const testResults = {
  passed: 0,
  failed: 0,
  total: 0,
  details: []
};

// Utility function to make HTTP requests
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', reject);
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

// Test function
async function runTest(testName, testFunction) {
  testResults.total++;
  console.log(`\n🧪 Running test: ${testName}`);
  
  try {
    await testFunction();
    testResults.passed++;
    testResults.details.push({ name: testName, status: 'PASSED' });
    console.log(`✅ ${testName} - PASSED`);
  } catch (error) {
    testResults.failed++;
    testResults.details.push({ name: testName, status: 'FAILED', error: error.message });
    console.log(`❌ ${testName} - FAILED: ${error.message}`);
  }
}

// Test 1: Health Check
async function testHealthCheck() {
  const response = await makeRequest(`${config.apiBaseUrl}/health`);
  
  if (response.statusCode !== 200) {
    throw new Error(`Expected status 200, got ${response.statusCode}`);
  }
  
  const data = JSON.parse(response.body);
  if (data.status !== 'healthy') {
    throw new Error(`Expected healthy status, got ${data.status}`);
  }
}

// Test 2: Authentication Required
async function testAuthenticationRequired() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/stylists`);
  
  if (response.statusCode !== 401) {
    throw new Error(`Expected status 401, got ${response.statusCode}`);
  }
  
  const data = JSON.parse(response.body);
  if (data.code !== 'MISSING_TOKEN') {
    throw new Error(`Expected MISSING_TOKEN code, got ${data.code}`);
  }
}

// Test 3: Invalid Token
async function testInvalidToken() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/stylists`, {
    headers: {
      'Authorization': 'Bearer invalid-token'
    }
  });
  
  if (response.statusCode !== 401) {
    throw new Error(`Expected status 401, got ${response.statusCode}`);
  }
  
  const data = JSON.parse(response.body);
  if (data.code !== 'INVALID_TOKEN') {
    throw new Error(`Expected INVALID_TOKEN code, got ${data.code}`);
  }
}

// Test 4: Valid Authentication
async function testValidAuthentication() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/stylists`, {
    headers: {
      'Authorization': `Bearer ${config.testUserToken}`
    }
  });
  
  if (response.statusCode !== 200) {
    throw new Error(`Expected status 200, got ${response.statusCode}`);
  }
  
  const data = JSON.parse(response.body);
  if (!Array.isArray(data)) {
    throw new Error(`Expected array response, got ${typeof data}`);
  }
}

// Test 5: Permission Denied
async function testPermissionDenied() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/admin/users`, {
    headers: {
      'Authorization': `Bearer ${config.testClientToken}`
    }
  });
  
  if (response.statusCode !== 403) {
    throw new Error(`Expected status 403, got ${response.statusCode}`);
  }
  
  const data = JSON.parse(response.body);
  if (data.code !== 'INSUFFICIENT_PERMISSIONS') {
    throw new Error(`Expected INSUFFICIENT_PERMISSIONS code, got ${data.code}`);
  }
}

// Test 6: Rate Limiting
async function testRateLimiting() {
  const requests = [];
  
  // Make 101 requests to test rate limiting
  for (let i = 0; i < 101; i++) {
    requests.push(
      makeRequest(`${config.apiBaseUrl}/api/stylists`, {
        headers: {
          'Authorization': `Bearer ${config.testUserToken}`
        }
      })
    );
  }
  
  const responses = await Promise.all(requests);
  const rateLimitedResponses = responses.filter(r => r.statusCode === 429);
  
  if (rateLimitedResponses.length === 0) {
    throw new Error('Rate limiting not working - no 429 responses received');
  }
}

// Test 7: Input Validation
async function testInputValidation() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/user/profile`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${config.testUserToken}`
    },
    body: {
      first_name: '<script>alert("xss")</script>',
      email: 'invalid-email'
    }
  });
  
  if (response.statusCode !== 400) {
    throw new Error(`Expected status 400 for invalid input, got ${response.statusCode}`);
  }
}

// Test 8: CORS Headers
async function testCORSHeaders() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/stylists`, {
    method: 'OPTIONS',
    headers: {
      'Origin': 'https://strandly.netlify.app',
      'Access-Control-Request-Method': 'GET'
    }
  });
  
  if (!response.headers['access-control-allow-origin']) {
    throw new Error('CORS headers not present');
  }
}

// Test 9: Security Headers
async function testSecurityHeaders() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/stylists`, {
    headers: {
      'Authorization': `Bearer ${config.testUserToken}`
    }
  });
  
  const requiredHeaders = [
    'x-content-type-options',
    'x-frame-options',
    'x-xss-protection'
  ];
  
  for (const header of requiredHeaders) {
    if (!response.headers[header]) {
      throw new Error(`Missing security header: ${header}`);
    }
  }
}

// Test 10: Audit Logging
async function testAuditLogging() {
  const response = await makeRequest(`${config.apiBaseUrl}/api/audit/log`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.testUserToken}`
    },
    body: {
      action: 'test_action',
      resource_type: 'test',
      resource_id: 'test-123'
    }
  });
  
  if (response.statusCode !== 200) {
    throw new Error(`Expected status 200 for audit logging, got ${response.statusCode}`);
  }
}

// Main test runner
async function runAllTests() {
  console.log('🔒 Starting Strandly Security Tests');
  console.log('=====================================');
  
  await runTest('Health Check', testHealthCheck);
  await runTest('Authentication Required', testAuthenticationRequired);
  await runTest('Invalid Token Rejection', testInvalidToken);
  await runTest('Valid Authentication', testValidAuthentication);
  await runTest('Permission Denied', testPermissionDenied);
  await runTest('Rate Limiting', testRateLimiting);
  await runTest('Input Validation', testInputValidation);
  await runTest('CORS Headers', testCORSHeaders);
  await runTest('Security Headers', testSecurityHeaders);
  await runTest('Audit Logging', testAuditLogging);
  
  // Print results
  console.log('\n📊 Test Results Summary');
  console.log('========================');
  console.log(`Total Tests: ${testResults.total}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);
  
  if (testResults.failed > 0) {
    console.log('\n❌ Failed Tests:');
    testResults.details
      .filter(test => test.status === 'FAILED')
      .forEach(test => {
        console.log(`  - ${test.name}: ${test.error}`);
      });
  }
  
  console.log('\n🔒 Security Test Complete!');
  
  // Exit with appropriate code
  process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('❌ Test runner failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runAllTests,
  runTest,
  makeRequest,
  config
};
