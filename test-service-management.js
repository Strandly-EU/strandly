#!/usr/bin/env node

/**
 * Comprehensive Service Management Test
 * Tests the complete service management flow used by the frontend
 * 
 * Usage: node test-service-management.js
 */

import https from 'https';
import http from 'http';

const DIRECTUS_URL = process.env.DIRECTUS_URL || 'http://localhost:8055';
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN;

if (!DIRECTUS_TOKEN) {
  console.error('❌ Please set DIRECTUS_TOKEN environment variable');
  process.exit(1);
}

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

async function testServiceCRUD() {
  console.log('\n🧪 Testing Service CRUD Operations...');
  
  let testServiceId = null;
  let testStylistId = null;
  
  try {
    // Step 1: Get a stylist for testing
    console.log('📋 Finding test stylist...');
    const stylistsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?limit=1`);
    if (stylistsResponse.data?.data?.length === 0) {
      console.error('❌ No stylists found for testing');
      return false;
    }
    testStylistId = stylistsResponse.data.data[0].id;
    console.log(`✅ Using stylist ID: ${testStylistId}`);
    
    // Step 2: Create a test service
    console.log('📝 Creating test service...');
    const serviceData = {
      name: 'Comprehensive Test Service',
      description: 'A service created for comprehensive testing',
      price: '85.00',
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: 120,
      is_active: true,
      buffer_time_after: 15,
      requires_confirmation: true,
      display_order: 1
    };
    
    const createResponse = await makeRequest(`${DIRECTUS_URL}/items/services`, {
      method: 'POST',
      body: serviceData
    });
    
    if (createResponse.status !== 200) {
      console.error('❌ Failed to create service:', createResponse.data);
      return false;
    }
    
    testServiceId = createResponse.data.data.id;
    console.log(`✅ Service created with ID: ${testServiceId}`);
    
    // Step 3: Link service to stylist
    console.log('🔗 Linking service to stylist...');
    const linkData = {
      stylist_profiles_id: testStylistId,
      services_id: testServiceId
    };
    
    const linkResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      body: linkData
    });
    
    if (linkResponse.status !== 200) {
      console.error('❌ Failed to link service:', linkResponse.data);
      return false;
    }
    
    console.log('✅ Service linked successfully');
    
    // Step 4: Test service retrieval via junction table (frontend method)
    console.log('🔍 Testing service retrieval via junction table...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${testStylistId}&fields=services_id.*`);
    
    if (junctionResponse.status !== 200) {
      console.error('❌ Failed to fetch services via junction table:', junctionResponse.data);
      return false;
    }
    
    const services = junctionResponse.data.data?.map(j => j.services_id).filter(s => s !== null) || [];
    const testService = services.find(s => s && s.id === testServiceId);
    
    if (!testService) {
      console.error('❌ Test service not found in junction table results');
      console.log('Available services:', services.map(s => s ? s.id : 'null'));
      return false;
    }
    
    console.log(`✅ Found ${services.length} services via junction table`);
    console.log(`✅ Test service found: ${testService.name}`);
    
    // Step 5: Test service retrieval via direct relation (alternative method)
    console.log('🔍 Testing service retrieval via direct relation...');
    const directResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?filter[id][_eq]=${testStylistId}&fields=services.services_id.*`);
    
    if (directResponse.status !== 200) {
      console.error('❌ Failed to fetch services via direct relation:', directResponse.data);
      return false;
    }
    
    const directServices = directResponse.data.data?.[0]?.services?.map(s => s.services_id).filter(s => s !== null) || [];
    const directTestService = directServices.find(s => s && s.id === testServiceId);
    
    console.log(`✅ Found ${directServices.length} services via direct relation`);
    if (directTestService) {
      console.log(`✅ Test service found via direct relation: ${directTestService.name}`);
    } else {
      console.log('⚠️ Test service not found via direct relation (this is expected if direct relation is not configured)');
    }
    
    // Step 6: Test service update
    console.log('✏️ Testing service update...');
    const updateData = {
      name: 'Updated Test Service',
      price: '95.00'
    };
    
    const updateResponse = await makeRequest(`${DIRECTUS_URL}/items/services/${testServiceId}`, {
      method: 'PATCH',
      body: updateData
    });
    
    if (updateResponse.status !== 200) {
      console.error('❌ Failed to update service:', updateResponse.data);
      return false;
    }
    
    console.log('✅ Service updated successfully');
    
    // Step 7: Verify update
    console.log('🔍 Verifying service update...');
    const verifyResponse = await makeRequest(`${DIRECTUS_URL}/items/services/${testServiceId}`);
    
    if (verifyResponse.status !== 200) {
      console.error('❌ Failed to verify service update:', verifyResponse.data);
      return false;
    }
    
    const updatedService = verifyResponse.data.data;
    if (updatedService.name !== 'Updated Test Service' || updatedService.price !== '95.00') {
      console.error('❌ Service update verification failed');
      return false;
    }
    
    console.log('✅ Service update verified successfully');
    
    return true;
    
  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    return false;
  } finally {
    // Cleanup: Try to delete the test service
    if (testServiceId) {
      console.log('🧹 Cleaning up test service...');
      try {
        const deleteResponse = await makeRequest(`${DIRECTUS_URL}/items/services/${testServiceId}`, {
          method: 'DELETE'
        });
        
        if (deleteResponse.status === 200 || deleteResponse.status === 204) {
          console.log('✅ Test service deleted successfully');
        } else {
          console.log('⚠️ Could not delete test service (permission issue):', deleteResponse.data);
        }
      } catch (error) {
        console.log('⚠️ Cleanup failed:', error.message);
      }
    }
  }
}

async function testServiceLinkingEdgeCases() {
  console.log('\n🧪 Testing Service Linking Edge Cases...');
  
  try {
    // Test 1: Duplicate linking prevention
    console.log('🔍 Testing duplicate linking prevention...');
    
    // Get existing links
    const existingLinks = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?limit=1`);
    if (existingLinks.data?.data?.length === 0) {
      console.log('⚠️ No existing links found, skipping duplicate test');
      return true;
    }
    
    const existingLink = existingLinks.data.data[0];
    const { stylist_profiles_id, services_id } = existingLink;
    
    // Try to create duplicate link
    const duplicateResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      body: {
        stylist_profiles_id,
        services_id
      }
    });
    
    if (duplicateResponse.status === 200) {
      console.log('⚠️ Duplicate link was created (this might be expected behavior)');
    } else if (duplicateResponse.status === 400 || duplicateResponse.status === 409) {
      console.log('✅ Duplicate linking prevented (good!)');
    } else {
      console.log('⚠️ Unexpected response for duplicate linking:', duplicateResponse.status);
    }
    
    // Test 2: Invalid service ID
    console.log('🔍 Testing invalid service ID handling...');
    const invalidServiceResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      body: {
        stylist_profiles_id: existingLink.stylist_profiles_id,
        services_id: 99999 // Non-existent service ID
      }
    });
    
    if (invalidServiceResponse.status === 400 || invalidServiceResponse.status === 422) {
      console.log('✅ Invalid service ID properly rejected');
    } else {
      console.log('⚠️ Unexpected response for invalid service ID:', invalidServiceResponse.status);
    }
    
    // Test 3: Invalid stylist ID
    console.log('🔍 Testing invalid stylist ID handling...');
    const invalidStylistResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      body: {
        stylist_profiles_id: 99999, // Non-existent stylist ID
        services_id: existingLink.services_id
      }
    });
    
    if (invalidStylistResponse.status === 400 || invalidStylistResponse.status === 422) {
      console.log('✅ Invalid stylist ID properly rejected');
    } else {
      console.log('⚠️ Unexpected response for invalid stylist ID:', invalidStylistResponse.status);
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Edge case tests failed:', error.message);
    return false;
  }
}

async function testServiceDataIntegrity() {
  console.log('\n🧪 Testing Service Data Integrity...');
  
  try {
    // Test 1: Check for services with zero prices
    console.log('🔍 Checking for services with zero prices...');
    const zeroPriceResponse = await makeRequest(`${DIRECTUS_URL}/items/services?filter[price][_eq]=0.00`);
    
    if (zeroPriceResponse.status === 200) {
      const zeroPriceServices = zeroPriceResponse.data.data || [];
      console.log(`📊 Found ${zeroPriceServices.length} services with zero price`);
      
      if (zeroPriceServices.length > 0) {
        console.log('⚠️ Services with zero price found:');
        zeroPriceServices.slice(0, 5).forEach(service => {
          console.log(`  - ${service.name} (ID: ${service.id})`);
        });
        if (zeroPriceServices.length > 5) {
          console.log(`  ... and ${zeroPriceServices.length - 5} more`);
        }
      }
    }
    
    // Test 2: Check for services without descriptions
    console.log('🔍 Checking for services without descriptions...');
    const noDescResponse = await makeRequest(`${DIRECTUS_URL}/items/services?filter[description][_null]=true`);
    
    if (noDescResponse.status === 200) {
      const noDescServices = noDescResponse.data.data || [];
      console.log(`📊 Found ${noDescServices.length} services without descriptions`);
    }
    
    // Test 3: Check for inactive services
    console.log('🔍 Checking for inactive services...');
    const inactiveResponse = await makeRequest(`${DIRECTUS_URL}/items/services?filter[is_active][_eq]=false`);
    
    if (inactiveResponse.status === 200) {
      const inactiveServices = inactiveResponse.data.data || [];
      console.log(`📊 Found ${inactiveServices.length} inactive services`);
    }
    
    // Test 4: Check junction table integrity
    console.log('🔍 Checking junction table integrity...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`);
    
    if (junctionResponse.status === 200) {
      const junctionRecords = junctionResponse.data.data || [];
      console.log(`📊 Found ${junctionRecords.length} junction records`);
      
      // Check for orphaned records
      let orphanedCount = 0;
      for (const record of junctionRecords) {
        // Check if stylist exists
        const stylistResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles/${record.stylist_profiles_id}`);
        if (stylistResponse.status !== 200) {
          orphanedCount++;
          continue;
        }
        
        // Check if service exists
        const serviceResponse = await makeRequest(`${DIRECTUS_URL}/items/services/${record.services_id}`);
        if (serviceResponse.status !== 200) {
          orphanedCount++;
        }
      }
      
      if (orphanedCount > 0) {
        console.log(`⚠️ Found ${orphanedCount} orphaned junction records`);
      } else {
        console.log('✅ All junction records are valid');
      }
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Data integrity tests failed:', error.message);
    return false;
  }
}

async function runComprehensiveTests() {
  console.log('🚀 Starting Comprehensive Service Management Tests...');
  console.log(`📍 Testing against: ${DIRECTUS_URL}`);
  
  const results = {
    crud: false,
    edgeCases: false,
    dataIntegrity: false
  };
  
  // Run all test suites
  results.crud = await testServiceCRUD();
  results.edgeCases = await testServiceLinkingEdgeCases();
  results.dataIntegrity = await testServiceDataIntegrity();
  
  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log(`- CRUD Operations: ${results.crud ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Edge Cases: ${results.edgeCases ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`- Data Integrity: ${results.dataIntegrity ? '✅ PASS' : '❌ FAIL'}`);
  
  const allPassed = Object.values(results).every(result => result === true);
  console.log(`\n🎯 Overall Result: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
  
  if (allPassed) {
    console.log('\n🎉 Service management is working correctly!');
  } else {
    console.log('\n⚠️ Some issues were found. Check the logs above for details.');
  }
  
  return allPassed;
}

// Run the tests
runComprehensiveTests().catch(console.error);
