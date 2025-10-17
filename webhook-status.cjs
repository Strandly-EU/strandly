#!/usr/bin/env node

/**
 * 📊 WEBHOOK STATUS MONITOR
 * 
 * This script provides a comprehensive status check of your webhook setup
 * including API server health, webhook functionality, and Directus connectivity.
 */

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

// Test API server health
async function testApiServerHealth() {
  log('\n🏥 Testing API Server Health...', 'cyan');
  
  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:3001/health', { method: 'GET' }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ 
          status: res.statusCode, 
          data: JSON.parse(data)
        }));
      });
      req.on('error', reject);
      req.end();
    });

    if (response.status === 200) {
      log('✅ API Server is running', 'green');
      log(`   Status: ${response.data.status}`, 'blue');
      log(`   Version: ${response.data.version}`, 'blue');
      log(`   Timestamp: ${response.data.timestamp}`, 'blue');
      return true;
    } else {
      log(`❌ API Server health check failed: ${response.status}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ API Server is not accessible:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Test webhook endpoint
async function testWebhookEndpoint() {
  log('\n🔗 Testing Webhook Endpoint...', 'cyan');
  
  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:3001/api/enhanced-clerk-webhook', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }, (res) => {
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

    if (response.status === 200) {
      log('✅ Webhook endpoint is accessible', 'green');
      log('   (Development mode - no signature verification)', 'blue');
      return true;
    } else if (response.status === 400 && response.data.includes('no svix headers')) {
      log('✅ Webhook endpoint is accessible', 'green');
      log('   (Missing headers error is expected)', 'blue');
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

// Test webhook with proper signature
async function testWebhookWithSignature() {
  log('\n🔐 Testing Webhook with Signature...', 'cyan');
  
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    log('❌ CLERK_WEBHOOK_SECRET not found in environment', 'red');
    return false;
  }

  const testPayload = {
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
      last_name: 'User',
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
  const payloadString = JSON.stringify(testPayload);
  const signedPayload = timestamp + '.' + payloadString;
  const signature = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload)
    .digest('base64');
  
  const headers = {
    'Content-Type': 'application/json',
    'svix-id': 'msg_' + Date.now(),
    'svix-timestamp': timestamp,
    'svix-signature': `v1,${signature}`
  };

  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:3001/api/enhanced-clerk-webhook', { 
        method: 'POST', 
        headers 
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ 
          status: res.statusCode, 
          data: data
        }));
      });
      
      req.on('error', reject);
      req.write(payloadString);
      req.end();
    });

    if (response.status === 200) {
      log('✅ Webhook with signature verification works', 'green');
      log(`   Response: ${response.data}`, 'blue');
      return true;
    } else {
      log(`❌ Webhook with signature failed: ${response.status}`, 'red');
      log(`   Response: ${response.data}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ Webhook test error:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Test Directus connectivity
async function testDirectusConnectivity() {
  log('\n🗄️  Testing Directus Connectivity...', 'cyan');
  
  const directusUrl = process.env.VITE_DIRECTUS_URL;
  const directusToken = process.env.DIRECTUS_TOKEN;
  
  if (!directusUrl || !directusToken) {
    log('❌ Directus configuration missing', 'red');
    log('   VITE_DIRECTUS_URL:', directusUrl ? '✅' : '❌', directusUrl ? 'green' : 'red');
    log('   DIRECTUS_TOKEN:', directusToken ? '✅' : '❌', directusToken ? 'green' : 'red');
    return false;
  }

  try {
    // Use fetch for HTTPS support
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(`${directusUrl}/items/user_profiles?limit=1`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${directusToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      log('✅ Directus connection successful', 'green');
      log(`   URL: ${directusUrl}`, 'blue');
      return true;
    } else {
      log(`❌ Directus connection failed: ${response.status}`, 'red');
      const errorText = await response.text();
      log(`   Response: ${errorText}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ Directus connection error:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Check environment variables
function checkEnvironmentVariables() {
  log('\n🔧 Checking Environment Variables...', 'cyan');
  
  const requiredVars = [
    'CLERK_WEBHOOK_SECRET',
    'VITE_DIRECTUS_URL',
    'DIRECTUS_TOKEN'
  ];

  let allPresent = true;
  
  requiredVars.forEach(varName => {
    const value = process.env[varName];
    if (value) {
      log(`   ${varName}: ✅`, 'green');
    } else {
      log(`   ${varName}: ❌`, 'red');
      allPresent = false;
    }
  });

  return allPresent;
}

// Display webhook configuration
function displayWebhookConfiguration() {
  log('\n⚙️  Webhook Configuration...', 'cyan');
  
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  const ngrokUrl = process.env.NGROK_URL || 'Not configured';
  
  log(`   Local URL: ${webhookUrl}`, 'blue');
  log(`   Ngrok URL: ${ngrokUrl}`, 'blue');
  log(`   Development Mode: ${process.env.WEBHOOK_DEV_MODE === 'true' ? 'Enabled' : 'Disabled'}`, 'blue');
  log(`   Node Environment: ${process.env.NODE_ENV || 'development'}`, 'blue');
}

// Main status check
async function runStatusCheck() {
  log('📊 WEBHOOK STATUS CHECK', 'bright');
  log('=======================', 'bright');

  const results = {
    environment: checkEnvironmentVariables(),
    apiServer: await testApiServerHealth(),
    webhookEndpoint: await testWebhookEndpoint(),
    webhookSignature: await testWebhookWithSignature(),
    directus: await testDirectusConnectivity()
  };

  displayWebhookConfiguration();

  log('\n📋 STATUS SUMMARY', 'bright');
  log('==================', 'bright');
  
  Object.entries(results).forEach(([test, passed]) => {
    const status = passed ? '✅ PASS' : '❌ FAIL';
    const color = passed ? 'green' : 'red';
    log(`${test.padEnd(20)}: ${status}`, color);
  });

  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(Boolean).length;
  const successRate = ((passedTests / totalTests) * 100).toFixed(1);

  log(`\nOverall Success Rate: ${successRate}% (${passedTests}/${totalTests})`, 
      successRate >= 80 ? 'green' : successRate >= 60 ? 'yellow' : 'red');

  if (successRate >= 80) {
    log('\n🎉 Your webhook setup is working well!', 'green');
  } else if (successRate >= 60) {
    log('\n⚠️  Your webhook setup has some issues that need attention.', 'yellow');
  } else {
    log('\n❌ Your webhook setup needs significant fixes.', 'red');
  }

  log('\n🔧 Next Steps:', 'cyan');
  if (!results.environment) {
    log('1. Fix missing environment variables', 'red');
  }
  if (!results.apiServer) {
    log('2. Start your API server: npm run start:secure', 'red');
  }
  if (!results.directus) {
    log('3. Check Directus connection and credentials', 'red');
  }
  if (results.webhookEndpoint && results.webhookSignature) {
    log('4. Set up ngrok tunnel: ngrok http 3001', 'blue');
    log('5. Configure webhook in Clerk Dashboard', 'blue');
    log('6. Test with real user signup', 'blue');
  }
}

// Run the status check
runStatusCheck().catch(console.error);
