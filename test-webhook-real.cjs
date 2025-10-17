#!/usr/bin/env node

/**
 * 🎯 REAL WEBHOOK TESTING SCRIPT
 * 
 * This script tests the webhook with real Clerk webhook payloads
 * and validates the complete user creation flow.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

const log = (message, color = 'reset') => {
  console.log(`${colors[color]}${message}${colors.reset}`);
};

// Load environment variables
require('dotenv').config();

// Generate proper Svix signature
function generateSvixSignature(payload, secret, timestamp) {
  const payloadString = JSON.stringify(payload);
  const signedPayload = timestamp + '.' + payloadString;
  const signature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('base64');
  
  return `v1,${signature}`;
}

// Test user.created webhook
async function testUserCreatedWebhook() {
  log('\n🧪 Testing user.created webhook...', 'cyan');
  
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    log('❌ CLERK_WEBHOOK_SECRET not found in environment', 'red');
    return false;
  }

  const mockUser = {
    type: 'user.created',
    data: {
      id: 'user_test_' + Date.now(),
      email_addresses: [
        {
          email_address: `testuser${Date.now()}@strandly.com`,
          id: 'email_' + Date.now()
        }
      ],
      first_name: 'Test',
      last_name: 'Stylist',
      unsafe_metadata: {
        userType: 'stylist',
        business_name: 'Test Hair Studio',
        years_experience: 3
      },
      created_at: Math.floor(Date.now() / 1000),
      updated_at: Math.floor(Date.now() / 1000)
    }
  };

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = generateSvixSignature(mockUser, webhookSecret, timestamp);
  
  const headers = {
    'Content-Type': 'application/json',
    'svix-id': 'msg_' + Date.now(),
    'svix-timestamp': timestamp,
    'svix-signature': signature
  };

  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request(webhookUrl, { 
        method: 'POST', 
        headers 
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ 
          status: res.statusCode, 
          data: data,
          headers: res.headers 
        }));
      });
      
      req.on('error', reject);
      req.write(JSON.stringify(mockUser));
      req.end();
    });

    if (response.status === 200) {
      log('✅ user.created webhook test successful!', 'green');
      log(`   Response: ${response.data}`, 'blue');
      return true;
    } else {
      log(`❌ user.created webhook test failed with status: ${response.status}`, 'red');
      log(`   Response: ${response.data}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ user.created webhook test error:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Test user.updated webhook
async function testUserUpdatedWebhook() {
  log('\n🧪 Testing user.updated webhook...', 'cyan');
  
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  
  const mockUser = {
    type: 'user.updated',
    data: {
      id: 'user_test_' + Date.now(),
      email_addresses: [
        {
          email_address: `updateduser${Date.now()}@strandly.com`,
          id: 'email_' + Date.now()
        }
      ],
      first_name: 'Updated',
      last_name: 'Stylist',
      unsafe_metadata: {
        userType: 'stylist',
        business_name: 'Updated Hair Studio',
        years_experience: 5
      },
      created_at: Math.floor(Date.now() / 1000),
      updated_at: Math.floor(Date.now() / 1000)
    }
  };

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = generateSvixSignature(mockUser, webhookSecret, timestamp);
  
  const headers = {
    'Content-Type': 'application/json',
    'svix-id': 'msg_' + Date.now(),
    'svix-timestamp': timestamp,
    'svix-signature': signature
  };

  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request(webhookUrl, { 
        method: 'POST', 
        headers 
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ 
          status: res.statusCode, 
          data: data,
          headers: res.headers 
        }));
      });
      
      req.on('error', reject);
      req.write(JSON.stringify(mockUser));
      req.end();
    });

    if (response.status === 200) {
      log('✅ user.updated webhook test successful!', 'green');
      log(`   Response: ${response.data}`, 'blue');
      return true;
    } else {
      log(`❌ user.updated webhook test failed with status: ${response.status}`, 'red');
      log(`   Response: ${response.data}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ user.updated webhook test error:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Test session.created webhook
async function testSessionCreatedWebhook() {
  log('\n🧪 Testing session.created webhook...', 'cyan');
  
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  
  const mockSession = {
    type: 'session.created',
    data: {
      id: 'sess_' + Date.now(),
      user_id: 'user_test_' + Date.now(),
      created_at: Math.floor(Date.now() / 1000)
    }
  };

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = generateSvixSignature(mockSession, webhookSecret, timestamp);
  
  const headers = {
    'Content-Type': 'application/json',
    'svix-id': 'msg_' + Date.now(),
    'svix-timestamp': timestamp,
    'svix-signature': signature
  };

  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request(webhookUrl, { 
        method: 'POST', 
        headers 
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ 
          status: res.statusCode, 
          data: data,
          headers: res.headers 
        }));
      });
      
      req.on('error', reject);
      req.write(JSON.stringify(mockSession));
      req.end();
    });

    if (response.status === 200) {
      log('✅ session.created webhook test successful!', 'green');
      log(`   Response: ${response.data}`, 'blue');
      return true;
    } else {
      log(`❌ session.created webhook test failed with status: ${response.status}`, 'red');
      log(`   Response: ${response.data}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ session.created webhook test error:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Test webhook endpoint health
async function testWebhookHealth() {
  log('\n🏥 Testing webhook endpoint health...', 'cyan');
  
  // First check if the API server is running
  try {
    const healthResponse = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:3001/health', { method: 'GET' }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ 
          status: res.statusCode, 
          data: data 
        }));
      });
      req.on('error', reject);
      req.end();
    });

    if (healthResponse.status !== 200) {
      log('❌ API server is not running properly', 'red');
      return false;
    }

    log('✅ API server is running', 'green');
  } catch (error) {
    log('❌ API server is not accessible:', 'red');
    log(`   Error: ${error.message}`, 'red');
    log('   Make sure your API server is running: npm run start:secure', 'yellow');
    return false;
  }

  // Now test the webhook endpoint with a POST request (without proper headers)
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  
  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request(webhookUrl, { method: 'POST' }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ 
          status: res.statusCode, 
          data: data 
        }));
      });
      req.on('error', reject);
      req.write('{}');
      req.end();
    });

    if (response.status === 400 && response.data.includes('no svix headers')) {
      log('✅ Webhook endpoint is healthy (Missing headers error is expected)', 'green');
      return true;
    } else {
      log(`⚠️  Unexpected webhook response: ${response.status}`, 'yellow');
      log(`   Response: ${response.data}`, 'yellow');
      return false;
    }
  } catch (error) {
    log('❌ Webhook endpoint is not accessible:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Main testing function
async function runWebhookTests() {
  log('🎯 REAL WEBHOOK TESTING', 'bright');
  log('=======================', 'bright');

  // Check if API server is running
  const healthOk = await testWebhookHealth();
  if (!healthOk) {
    log('\n❌ Cannot proceed with webhook tests. Please start your API server first.', 'red');
    return;
  }

  // Run all webhook tests
  const tests = [
    { name: 'user.created', fn: testUserCreatedWebhook },
    { name: 'user.updated', fn: testUserUpdatedWebhook },
    { name: 'session.created', fn: testSessionCreatedWebhook }
  ];

  let passedTests = 0;
  let totalTests = tests.length;

  for (const test of tests) {
    const result = await test.fn();
    if (result) {
      passedTests++;
    }
  }

  // Summary
  log('\n📊 TEST SUMMARY', 'bright');
  log('================', 'bright');
  log(`Passed: ${passedTests}/${totalTests}`, passedTests === totalTests ? 'green' : 'yellow');
  
  if (passedTests === totalTests) {
    log('\n✅ All webhook tests passed! Your webhook is working correctly.', 'green');
  } else {
    log('\n⚠️  Some webhook tests failed. Check the errors above.', 'yellow');
  }

  log('\n🔧 Next steps:', 'cyan');
  log('1. Set up ngrok tunnel: ngrok http 3001', 'blue');
  log('2. Configure webhook in Clerk Dashboard with your ngrok URL', 'blue');
  log('3. Test with real user signup in your app', 'blue');
}

// Run the tests
runWebhookTests().catch(console.error);
