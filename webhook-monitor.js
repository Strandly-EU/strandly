#!/usr/bin/env node

/**
 * 📊 WEBHOOK MONITORING SCRIPT
 * 
 * This script monitors webhook activity and provides real-time feedback
 * on webhook processing, including success/failure rates and performance metrics.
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

// Statistics tracking
const stats = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  averageResponseTime: 0,
  lastRequestTime: null,
  eventTypes: {},
  errors: []
};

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

// Send webhook request and track metrics
async function sendWebhookRequest(payload, eventType) {
  const startTime = Date.now();
  const webhookUrl = 'http://localhost:3001/api/enhanced-clerk-webhook';
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    throw new Error('CLERK_WEBHOOK_SECRET not found in environment');
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = generateSvixSignature(payload, webhookSecret, timestamp);
  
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
      req.write(JSON.stringify(payload));
      req.end();
    });

    const responseTime = Date.now() - startTime;
    
    // Update statistics
    stats.totalRequests++;
    stats.lastRequestTime = new Date().toISOString();
    
    if (!stats.eventTypes[eventType]) {
      stats.eventTypes[eventType] = { total: 0, successful: 0, failed: 0 };
    }
    stats.eventTypes[eventType].total++;

    if (response.status === 200) {
      stats.successfulRequests++;
      stats.eventTypes[eventType].successful++;
      log(`✅ ${eventType} - Success (${responseTime}ms)`, 'green');
    } else {
      stats.failedRequests++;
      stats.eventTypes[eventType].failed++;
      stats.errors.push({
        timestamp: new Date().toISOString(),
        eventType,
        status: response.status,
        response: response.data,
        responseTime
      });
      log(`❌ ${eventType} - Failed (${response.status}) - ${responseTime}ms`, 'red');
    }

    // Update average response time
    stats.averageResponseTime = (stats.averageResponseTime + responseTime) / 2;

    return { success: response.status === 200, responseTime, status: response.status };

  } catch (error) {
    const responseTime = Date.now() - startTime;
    stats.failedRequests++;
    stats.eventTypes[eventType].failed++;
    stats.errors.push({
      timestamp: new Date().toISOString(),
      eventType,
      error: error.message,
      responseTime
    });
    
    log(`❌ ${eventType} - Error: ${error.message} (${responseTime}ms)`, 'red');
    return { success: false, responseTime, error: error.message };
  }
}

// Generate test payloads
function generateTestPayloads() {
  const baseTime = Date.now();
  
  return [
    {
      type: 'user.created',
      data: {
        id: 'user_test_' + baseTime,
        email_addresses: [
          {
            email_address: `testuser${baseTime}@strandly.com`,
            id: 'email_' + baseTime
          }
        ],
        first_name: 'Test',
        last_name: 'Stylist',
        unsafe_metadata: {
          userType: 'stylist',
          business_name: 'Test Hair Studio',
          years_experience: 3
        },
        created_at: Math.floor(baseTime / 1000),
        updated_at: Math.floor(baseTime / 1000)
      }
    },
    {
      type: 'user.updated',
      data: {
        id: 'user_test_' + (baseTime + 1),
        email_addresses: [
          {
            email_address: `updateduser${baseTime}@strandly.com`,
            id: 'email_' + (baseTime + 1)
          }
        ],
        first_name: 'Updated',
        last_name: 'Stylist',
        unsafe_metadata: {
          userType: 'stylist',
          business_name: 'Updated Hair Studio',
          years_experience: 5
        },
        created_at: Math.floor(baseTime / 1000),
        updated_at: Math.floor(baseTime / 1000)
      }
    },
    {
      type: 'session.created',
      data: {
        id: 'sess_' + baseTime,
        user_id: 'user_test_' + baseTime,
        created_at: Math.floor(baseTime / 1000)
      }
    }
  ];
}

// Display statistics
function displayStats() {
  log('\n📊 WEBHOOK STATISTICS', 'bright');
  log('=====================', 'bright');
  
  const successRate = stats.totalRequests > 0 ? 
    ((stats.successfulRequests / stats.totalRequests) * 100).toFixed(2) : 0;
  
  log(`Total Requests: ${stats.totalRequests}`, 'cyan');
  log(`Successful: ${stats.successfulRequests}`, 'green');
  log(`Failed: ${stats.failedRequests}`, 'red');
  log(`Success Rate: ${successRate}%`, successRate > 90 ? 'green' : 'yellow');
  log(`Average Response Time: ${stats.averageResponseTime.toFixed(2)}ms`, 'blue');
  
  if (stats.lastRequestTime) {
    log(`Last Request: ${stats.lastRequestTime}`, 'blue');
  }

  log('\n📈 Event Type Breakdown:', 'cyan');
  Object.entries(stats.eventTypes).forEach(([eventType, data]) => {
    const eventSuccessRate = data.total > 0 ? 
      ((data.successful / data.total) * 100).toFixed(2) : 0;
    log(`  ${eventType}: ${data.successful}/${data.total} (${eventSuccessRate}%)`, 
        eventSuccessRate > 90 ? 'green' : 'yellow');
  });

  if (stats.errors.length > 0) {
    log('\n❌ Recent Errors:', 'red');
    stats.errors.slice(-5).forEach((error, index) => {
      log(`  ${index + 1}. ${error.timestamp} - ${error.eventType}: ${error.status || error.error}`, 'red');
    });
  }
}

// Run continuous monitoring
async function runContinuousMonitoring(intervalMs = 5000) {
  log('🔄 Starting continuous webhook monitoring...', 'cyan');
  log(`   Interval: ${intervalMs}ms`, 'blue');
  log('   Press Ctrl+C to stop', 'yellow');
  
  const testPayloads = generateTestPayloads();
  let payloadIndex = 0;

  const interval = setInterval(async () => {
    const payload = testPayloads[payloadIndex % testPayloads.length];
    const eventType = payload.type;
    
    log(`\n🔄 Sending ${eventType} webhook...`, 'cyan');
    await sendWebhookRequest(payload, eventType);
    
    displayStats();
    
    payloadIndex++;
  }, intervalMs);

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    log('\n\n🛑 Stopping webhook monitoring...', 'yellow');
    clearInterval(interval);
    displayStats();
    log('👋 Monitoring stopped. Goodbye!', 'green');
    process.exit(0);
  });
}

// Run single test batch
async function runTestBatch() {
  log('🧪 Running webhook test batch...', 'cyan');
  
  const testPayloads = generateTestPayloads();
  
  for (const payload of testPayloads) {
    const eventType = payload.type;
    log(`\n🔄 Testing ${eventType}...`, 'cyan');
    await sendWebhookRequest(payload, eventType);
    
    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  displayStats();
}

// Main function
async function main() {
  log('📊 WEBHOOK MONITOR', 'bright');
  log('==================', 'bright');

  const args = process.argv.slice(2);
  const mode = args[0] || 'batch';

  if (mode === 'continuous') {
    const interval = parseInt(args[1]) || 5000;
    await runContinuousMonitoring(interval);
  } else if (mode === 'batch') {
    await runTestBatch();
  } else {
    log('Usage:', 'yellow');
    log('  node webhook-monitor.js [mode] [interval]', 'blue');
    log('', 'reset');
    log('Modes:', 'yellow');
    log('  batch      - Run a single test batch (default)', 'blue');
    log('  continuous - Run continuous monitoring', 'blue');
    log('', 'reset');
    log('Examples:', 'yellow');
    log('  node webhook-monitor.js batch', 'blue');
    log('  node webhook-monitor.js continuous 3000', 'blue');
  }
}

// Run the monitor
main().catch(console.error);


