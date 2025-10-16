#!/usr/bin/env node

/**
 * Final Service Management Test
 * Comprehensive test to verify service management functionality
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

async function runFinalTest() {
  console.log('🎯 Final Service Management Test');
  console.log('================================');
  
  const results = {
    servicesCollection: false,
    junctionTable: false,
    serviceCreation: false,
    serviceLinking: false,
    serviceRetrieval: false,
    dataIntegrity: false
  };
  
  try {
    // Test 1: Services Collection
    console.log('\n1️⃣ Testing Services Collection...');
    const servicesResponse = await makeRequest(`${DIRECTUS_URL}/items/services?limit=5`);
    if (servicesResponse.status === 200 && servicesResponse.data.data) {
      console.log(`✅ Services collection working (${servicesResponse.data.data.length} services found)`);
      results.servicesCollection = true;
    } else {
      console.log('❌ Services collection failed');
    }
    
    // Test 2: Junction Table
    console.log('\n2️⃣ Testing Junction Table...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`);
    if (junctionResponse.status === 200 && junctionResponse.data.data) {
      const validLinks = junctionResponse.data.data.filter(link => link.services_id !== null);
      console.log(`✅ Junction table working (${validLinks.length} valid links)`);
      results.junctionTable = true;
    } else {
      console.log('❌ Junction table failed');
    }
    
    // Test 3: Service Creation
    console.log('\n3️⃣ Testing Service Creation...');
    const serviceData = {
      name: 'Final Test Service',
      description: 'Service for final testing',
      price: '100.00',
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: 120,
      is_active: true,
      buffer_time_after: 20,
      requires_confirmation: true,
      display_order: 1
    };
    
    const createResponse = await makeRequest(`${DIRECTUS_URL}/items/services`, {
      method: 'POST',
      body: serviceData
    });
    
    if (createResponse.status === 200 && createResponse.data.data) {
      console.log(`✅ Service creation working (ID: ${createResponse.data.data.id})`);
      results.serviceCreation = true;
      
      const serviceId = createResponse.data.data.id;
      
      // Test 4: Service Linking
      console.log('\n4️⃣ Testing Service Linking...');
      const stylistsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?limit=1`);
      if (stylistsResponse.data.data && stylistsResponse.data.data.length > 0) {
        const stylistId = stylistsResponse.data.data[0].id;
        
        const linkData = {
          stylist_profiles_id: stylistId,
          services_id: serviceId
        };
        
        const linkResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
          method: 'POST',
          body: linkData
        });
        
        if (linkResponse.status === 200 && linkResponse.data.data) {
          console.log(`✅ Service linking working (Link ID: ${linkResponse.data.data.id})`);
          results.serviceLinking = true;
          
          // Test 5: Service Retrieval
          console.log('\n5️⃣ Testing Service Retrieval...');
          
          // Test junction table query
          const junctionQueryResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`);
          if (junctionQueryResponse.status === 200) {
            const junctionServices = junctionQueryResponse.data.data || [];
            const validServices = junctionServices.filter(j => j.services_id !== null);
            const testService = validServices.find(j => j.services_id.id === serviceId);
            
            if (testService) {
              console.log(`✅ Junction table retrieval working (found: ${testService.services_id.name})`);
              results.serviceRetrieval = true;
            } else {
              console.log('❌ Junction table retrieval failed - test service not found');
            }
          }
          
          // Test direct relation query
          const directQueryResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?filter[id][_eq]=${stylistId}&fields=services.services_id.*`);
          if (directQueryResponse.status === 200) {
            const directServices = directQueryResponse.data.data[0]?.services || [];
            const validDirectServices = directServices.filter(s => s.services_id !== null);
            console.log(`📊 Direct relation query: ${validDirectServices.length} valid services`);
          }
        } else {
          console.log('❌ Service linking failed');
        }
      }
      
      // Cleanup
      console.log('\n🧹 Cleaning up test service...');
      try {
        await makeRequest(`${DIRECTUS_URL}/items/services/${serviceId}`, { method: 'DELETE' });
        console.log('✅ Test service cleaned up');
      } catch (error) {
        console.log('⚠️ Could not clean up test service');
      }
    } else {
      console.log('❌ Service creation failed');
    }
    
    // Test 6: Data Integrity
    console.log('\n6️⃣ Testing Data Integrity...');
    const integrityResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`);
    if (integrityResponse.status === 200) {
      const allLinks = integrityResponse.data.data || [];
      const nullServiceLinks = allLinks.filter(link => link.services_id === null);
      const validLinks = allLinks.filter(link => link.services_id !== null);
      
      console.log(`📊 Total junction records: ${allLinks.length}`);
      console.log(`📊 Valid links: ${validLinks.length}`);
      console.log(`📊 Null service_id links: ${nullServiceLinks.length}`);
      
      if (nullServiceLinks.length === 0) {
        console.log('✅ Data integrity good - no null service_id links');
        results.dataIntegrity = true;
      } else {
        console.log('⚠️ Data integrity issue - null service_id links found');
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
  
  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log('========================');
  console.log(`Services Collection: ${results.servicesCollection ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Junction Table: ${results.junctionTable ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Service Creation: ${results.serviceCreation ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Service Linking: ${results.serviceLinking ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Service Retrieval: ${results.serviceRetrieval ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Data Integrity: ${results.dataIntegrity ? '✅ PASS' : '❌ FAIL'}`);
  
  const passedTests = Object.values(results).filter(result => result === true).length;
  const totalTests = Object.keys(results).length;
  
  console.log(`\n🎯 Overall Score: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! Service management is working correctly.');
  } else if (passedTests >= totalTests * 0.8) {
    console.log('✅ Most tests passed! Service management is mostly working with minor issues.');
  } else {
    console.log('⚠️ Several tests failed. Service management needs attention.');
  }
  
  // Recommendations
  console.log('\n💡 Recommendations:');
  console.log('===================');
  
  if (!results.dataIntegrity) {
    console.log('1. Clean up null service_id records in junction table');
  }
  
  if (!results.serviceRetrieval) {
    console.log('2. Check Directus relation configuration for stylist_profiles -> services');
  }
  
  if (!results.serviceLinking) {
    console.log('3. Verify junction table permissions and constraints');
  }
  
  if (results.servicesCollection && results.junctionTable && results.serviceCreation && results.serviceLinking && results.serviceRetrieval) {
    console.log('✅ Service management is working correctly!');
    console.log('✅ Your frontend should be able to create, link, and retrieve services properly.');
  }
  
  return results;
}

runFinalTest().catch(console.error);
