#!/usr/bin/env node

/**
 * 🔧 WEBHOOK TESTING SETUP FOR LOCALHOST
 * 
 * This script helps you set up and test Clerk webhooks in your localhost environment.
 * It includes:
 * 1. Environment validation
 * 2. Webhook endpoint testing
 * 3. Mock webhook payload generation
 * 4. ngrok tunnel setup instructions
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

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

// Check if .env file exists and has required variables
function checkEnvironment() {
  log('\n🔍 Checking environment configuration...', 'cyan');
  
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    log('❌ .env file not found!', 'red');
    log('   Please create a .env file with the following variables:', 'yellow');
    log('   CLERK_WEBHOOK_SECRET=your_webhook_secret_here', 'yellow');
    log('   VITE_DIRECTUS_URL=https://your-directus-instance.com', 'yellow');
    log('   DIRECTUS_TOKEN=your_directus_token_here', 'yellow');
    return false;
  }

  const envContent = fs.readFileSync(envPath, 'utf8');
  const requiredVars = [
    'CLERK_WEBHOOK_SECRET',
    'VITE_DIRECTUS_URL', 
    'DIRECTUS_TOKEN'
  ];

  const missingVars = requiredVars.filter(varName => 
    !envContent.includes(`${varName}=`) || 
    envContent.includes(`${varName}=`) && !envContent.split(`${varName}=`)[1]?.split('\n')[0]?.trim()
  );

  if (missingVars.length > 0) {
    log('❌ Missing required environment variables:', 'red');
    missingVars.forEach(varName => {
      log(`   - ${varName}`, 'yellow');
    });
    return false;
  }

  log('✅ Environment configuration looks good!', 'green');
  return true;
}

// Test webhook endpoint
async function testWebhookEndpoint() {
  log('\n🧪 Testing webhook endpoint...', 'cyan');
  
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  
  try {
    const response = await new Promise((resolve, reject) => {
      const req = http.request(webhookUrl, { method: 'GET' }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data }));
      });
      req.on('error', reject);
      req.end();
    });

    if (response.status === 405) {
      log('✅ Webhook endpoint is running (Method Not Allowed is expected for GET)', 'green');
      return true;
    } else {
      log(`⚠️  Unexpected response: ${response.status}`, 'yellow');
      log(`   Response: ${response.data}`, 'yellow');
      return false;
    }
  } catch (error) {
    log('❌ Webhook endpoint is not accessible:', 'red');
    log(`   Error: ${error.message}`, 'red');
    log('   Make sure your API server is running on port 3001', 'yellow');
    return false;
  }
}

// Generate mock webhook payload
function generateMockPayload(eventType = 'user.created') {
  const basePayload = {
    type: eventType,
    data: {
      id: 'user_' + Math.random().toString(36).substr(2, 9),
      email_addresses: [
        {
          email_address: `test${Math.floor(Math.random() * 1000)}@example.com`,
          id: 'email_' + Math.random().toString(36).substr(2, 9)
        }
      ],
      first_name: 'Test',
      last_name: 'User',
      unsafe_metadata: {
        userType: 'stylist',
        business_name: 'Test Hair Studio',
        years_experience: 5
      },
      created_at: Math.floor(Date.now() / 1000),
      updated_at: Math.floor(Date.now() / 1000)
    }
  };

  if (eventType === 'user.updated') {
    basePayload.data.first_name = 'Updated Test';
    basePayload.data.unsafe_metadata.business_name = 'Updated Hair Studio';
  }

  if (eventType === 'session.created') {
    basePayload.data = {
      id: 'sess_' + Math.random().toString(36).substr(2, 9),
      user_id: 'user_' + Math.random().toString(36).substr(2, 9),
      created_at: Math.floor(Date.now() / 1000)
    };
  }

  return basePayload;
}

// Test webhook with mock payload
async function testWebhookWithMockPayload() {
  log('\n🎭 Testing webhook with mock payload...', 'cyan');
  
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  const mockPayload = generateMockPayload('user.created');
  
  // Generate mock Svix headers (simplified for testing)
  const payload = JSON.stringify(mockPayload);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET || 'test_secret';
  
  // Simple signature generation (for testing only)
  const crypto = require('crypto');
  const signature = crypto
    .createHmac('sha256', webhookSecret)
    .update(timestamp + payload)
    .digest('base64');

  const headers = {
    'Content-Type': 'application/json',
    'svix-id': 'msg_' + Math.random().toString(36).substr(2, 9),
    'svix-timestamp': timestamp,
    'svix-signature': `v1,${signature}`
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
      req.write(payload);
      req.end();
    });

    if (response.status === 200) {
      log('✅ Webhook test successful!', 'green');
      log(`   Response: ${response.data}`, 'blue');
      return true;
    } else {
      log(`❌ Webhook test failed with status: ${response.status}`, 'red');
      log(`   Response: ${response.data}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ Webhook test error:', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

// Generate ngrok setup instructions
function generateNgrokInstructions() {
  log('\n🌐 Setting up ngrok for webhook testing...', 'cyan');
  
  const instructions = `
To test webhooks with Clerk, you need to expose your localhost to the internet using ngrok:

1. Install ngrok:
   npm install -g ngrok
   # OR
   brew install ngrok

2. Start your API server:
   npm run start:secure

3. In a new terminal, expose port 3001:
   ngrok http 3001

4. Copy the HTTPS URL (e.g., https://abc123.ngrok.io)

5. Configure webhook in Clerk Dashboard:
   - Go to https://dashboard.clerk.com
   - Navigate to Webhooks
   - Create a new webhook
   - Set endpoint URL: https://abc123.ngrok.io/api/enhanced-clerk-webhook
   - Select events: user.created, user.updated, user.deleted, session.created
   - Copy the webhook secret to your .env file

6. Test the webhook by creating a new user in your app
`;

  log(instructions, 'blue');
}

// Main testing function
async function runTests() {
  log('🚀 WEBHOOK TESTING SETUP', 'bright');
  log('========================', 'bright');

  // Step 1: Check environment
  const envOk = checkEnvironment();
  if (!envOk) {
    log('\n❌ Environment setup incomplete. Please fix the issues above.', 'red');
    return;
  }

  // Step 2: Test webhook endpoint
  const endpointOk = await testWebhookEndpoint();
  if (!endpointOk) {
    log('\n❌ Webhook endpoint not accessible. Please start your API server:', 'red');
    log('   npm run start:secure', 'yellow');
    return;
  }

  // Step 3: Test with mock payload
  const mockTestOk = await testWebhookWithMockPayload();
  if (!mockTestOk) {
    log('\n⚠️  Mock webhook test failed. Check your webhook implementation.', 'yellow');
  }

  // Step 4: Generate ngrok instructions
  generateNgrokInstructions();

  log('\n✅ Webhook testing setup complete!', 'green');
  log('\nNext steps:', 'cyan');
  log('1. Set up ngrok tunnel (see instructions above)', 'blue');
  log('2. Configure webhook in Clerk Dashboard', 'blue');
  log('3. Test with real user creation', 'blue');
}

// Run the tests
runTests().catch(console.error);


