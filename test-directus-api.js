#!/usr/bin/env node

/**
 * Directus API Test Script
 * This script tests the service management functionality in your Directus backend
 * 
 * Usage: node test-directus-api.js
 * 
 * Make sure to set these environment variables:
 * - DIRECTUS_URL: Your Directus instance URL
 * - DIRECTUS_TOKEN: Your API token
 */

import https from 'https';
import http from 'http';

// Configuration
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'http://localhost:8055';
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN;

if (!DIRECTUS_TOKEN) {
  console.error('❌ Please set DIRECTUS_TOKEN environment variable');
  process.exit(1);
}

// Helper function to make HTTP requests
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    
    const requestOptions = {
      ...options,
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const req = client.request(url, requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({ status: res.statusCode, data: jsonData, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: data, headers: res.headers });
        }
      });
    });

    req.on('error', reject);
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

// Test functions
async function testServicesCollection() {
  console.log('\n🔍 Testing Services Collection...');
  
  try {
    // Test 1: Get all services
    console.log('📋 Fetching all services...');
    const response = await makeRequest(`${DIRECTUS_URL}/items/services`);
    console.log(`✅ Status: ${response.status}`);
    console.log(`📊 Found ${response.data?.data?.length || 0} services`);
    
    if (response.data?.data?.length > 0) {
      console.log('📝 Sample service:', JSON.stringify(response.data.data[0], null, 2));
    }
    
    return response.data?.data || [];
  } catch (error) {
    console.error('❌ Failed to fetch services:', error.message);
    return [];
  }
}

async function testJunctionTable() {
  console.log('\n🔍 Testing Junction Table (stylist_profiles_services)...');
  
  try {
    const response = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`);
    console.log(`✅ Status: ${response.status}`);
    console.log(`📊 Found ${response.data?.data?.length || 0} service-stylist links`);
    
    if (response.data?.data?.length > 0) {
      console.log('📝 Sample junction record:', JSON.stringify(response.data.data[0], null, 2));
    }
    
    return response.data?.data || [];
  } catch (error) {
    console.error('❌ Failed to fetch junction table:', error.message);
    return [];
  }
}

async function testStylistProfiles() {
  console.log('\n🔍 Testing Stylist Profiles with Services...');
  
  try {
    const response = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?fields=*,services.services_id.*`);
    console.log(`✅ Status: ${response.status}`);
    console.log(`📊 Found ${response.data?.data?.length || 0} stylist profiles`);
    
    if (response.data?.data?.length > 0) {
      const stylist = response.data.data[0];
      console.log('📝 Sample stylist:', {
        id: stylist.id,
        business_name: stylist.business_name,
        services_count: stylist.services?.length || 0,
        services: stylist.services?.map(s => s.services_id?.name || 'Unknown')
      });
    }
    
    return response.data?.data || [];
  } catch (error) {
    console.error('❌ Failed to fetch stylist profiles:', error.message);
    return [];
  }
}

async function testCreateService() {
  console.log('\n🔍 Testing Service Creation...');
  
  const testService = {
    name: 'Test Service API',
    description: 'This is a test service created via API',
    price: '75.00',
    currency: 'EUR',
    price_is_from: false,
    duration_minutes: 90,
    is_active: true,
    buffer_time_after: 20,
    requires_confirmation: true,
    display_order: 99
  };
  
  try {
    const response = await makeRequest(`${DIRECTUS_URL}/items/services`, {
      method: 'POST',
      body: testService
    });
    
    console.log(`✅ Status: ${response.status}`);
    if (response.status === 200 || response.status === 201) {
      console.log('✅ Service created successfully:', response.data);
      return response.data;
    } else {
      console.error('❌ Failed to create service:', response.data);
      return null;
    }
  } catch (error) {
    console.error('❌ Failed to create service:', error.message);
    return null;
  }
}

async function testLinkServiceToStylist(serviceId, stylistId) {
  console.log('\n🔍 Testing Service Linking...');
  
  const linkData = {
    stylist_profiles_id: stylistId,
    services_id: serviceId
  };
  
  try {
    const response = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      body: linkData
    });
    
    console.log(`✅ Status: ${response.status}`);
    if (response.status === 200 || response.status === 201) {
      console.log('✅ Service linked successfully:', response.data);
      return response.data;
    } else {
      console.error('❌ Failed to link service:', response.data);
      return null;
    }
  } catch (error) {
    console.error('❌ Failed to link service:', error.message);
    return null;
  }
}

async function testServiceRetrieval(stylistId) {
  console.log('\n🔍 Testing Service Retrieval for Stylist...');
  
  try {
    // Test via junction table
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`);
    console.log(`✅ Junction table status: ${junctionResponse.status}`);
    console.log(`📊 Found ${junctionResponse.data?.data?.length || 0} services via junction table`);
    
    // Test via direct relation
    const directResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?filter[id][_eq]=${stylistId}&fields=services.services_id.*`);
    console.log(`✅ Direct relation status: ${directResponse.status}`);
    console.log(`📊 Found ${directResponse.data?.data?.[0]?.services?.length || 0} services via direct relation`);
    
    return {
      junction: junctionResponse.data?.data || [],
      direct: directResponse.data?.data?.[0]?.services || []
    };
  } catch (error) {
    console.error('❌ Failed to test service retrieval:', error.message);
    return { junction: [], direct: [] };
  }
}

async function cleanupTestService(serviceId) {
  console.log('\n🧹 Cleaning up test service...');
  
  try {
    const response = await makeRequest(`${DIRECTUS_URL}/items/services/${serviceId}`, {
      method: 'DELETE'
    });
    
    console.log(`✅ Status: ${response.status}`);
    if (response.status === 200 || response.status === 204) {
      console.log('✅ Test service deleted successfully');
    } else {
      console.log('⚠️ Could not delete test service:', response.data);
    }
  } catch (error) {
    console.log('⚠️ Failed to delete test service:', error.message);
  }
}

// Main test function
async function runTests() {
  console.log('🚀 Starting Directus API Tests...');
  console.log(`📍 Testing against: ${DIRECTUS_URL}`);
  
  // Test 1: Basic collections
  const services = await testServicesCollection();
  const junctionRecords = await testJunctionTable();
  const stylists = await testStylistProfiles();
  
  // Test 2: Service creation and linking
  let testService = null;
  let testStylistId = null;
  
  if (stylists.length > 0) {
    testStylistId = stylists[0].id;
    console.log(`\n🎯 Using stylist ID ${testStylistId} for testing`);
    
    testService = await testCreateService();
    
    if (testService && testStylistId) {
      await testLinkServiceToStylist(testService.id, testStylistId);
      await testServiceRetrieval(testStylistId);
    }
  } else {
    console.log('⚠️ No stylists found, skipping service linking tests');
  }
  
  // Test 3: Cleanup
  if (testService) {
    await cleanupTestService(testService.id);
  }
  
  // Summary
  console.log('\n📊 Test Summary:');
  console.log(`- Services in database: ${services.length}`);
  console.log(`- Junction records: ${junctionRecords.length}`);
  console.log(`- Stylist profiles: ${stylists.length}`);
  console.log(`- Test service created: ${testService ? 'Yes' : 'No'}`);
  
  console.log('\n✅ Tests completed!');
}

// Run the tests
runTests().catch(console.error);
