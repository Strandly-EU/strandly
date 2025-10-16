#!/usr/bin/env node

/**
 * Fix Junction Table
 * Clean up null service_id records and test proper functionality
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

async function fixJunctionTable() {
  console.log('🔧 Fixing Junction Table...');
  
  try {
    // Step 1: Get all junction records
    console.log('📋 Getting all junction records...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`);
    const allRecords = junctionResponse.data.data || [];
    console.log(`📊 Total junction records: ${allRecords.length}`);
    
    // Step 2: Identify null service_id records
    const nullServiceRecords = allRecords.filter(record => record.services_id === null);
    const validRecords = allRecords.filter(record => record.services_id !== null);
    
    console.log(`📊 Records with null service_id: ${nullServiceRecords.length}`);
    console.log(`📊 Valid records: ${validRecords.length}`);
    
    if (nullServiceRecords.length > 0) {
      console.log('🧹 Cleaning up null service_id records...');
      
      for (const record of nullServiceRecords) {
        try {
          const deleteResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services/${record.id}`, {
            method: 'DELETE'
          });
          
          if (deleteResponse.status === 200 || deleteResponse.status === 204) {
            console.log(`✅ Deleted null record: ${record.id}`);
          } else {
            console.log(`⚠️ Could not delete record ${record.id}: ${deleteResponse.status}`);
          }
        } catch (error) {
          console.log(`⚠️ Error deleting record ${record.id}: ${error.message}`);
        }
      }
    }
    
    // Step 3: Verify cleanup
    console.log('🔍 Verifying cleanup...');
    const verifyResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`);
    const cleanedRecords = verifyResponse.data.data || [];
    console.log(`📊 Records after cleanup: ${cleanedRecords.length}`);
    
    // Step 4: Test service creation and linking
    console.log('🧪 Testing service creation and linking...');
    
    // Get a stylist
    const stylistsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?limit=1`);
    const stylist = stylistsResponse.data.data[0];
    console.log(`✅ Using stylist: ${stylist.business_name} (ID: ${stylist.id})`);
    
    // Create a service
    const serviceData = {
      name: 'Fixed Junction Test Service',
      description: 'Service to test fixed junction table',
      price: '75.00',
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: 90,
      is_active: true,
      buffer_time_after: 15,
      requires_confirmation: true,
      display_order: 1
    };
    
    const createResponse = await makeRequest(`${DIRECTUS_URL}/items/services`, {
      method: 'POST',
      body: serviceData
    });
    
    const service = createResponse.data.data;
    console.log(`✅ Service created: ${service.name} (ID: ${service.id})`);
    
    // Link service to stylist
    const linkData = {
      stylist_profiles_id: stylist.id,
      services_id: service.id
    };
    
    const linkResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      body: linkData
    });
    
    console.log(`✅ Link created: ${linkResponse.data.data.id}`);
    
    // Test retrieval via junction table
    console.log('🔍 Testing retrieval via junction table...');
    const junctionTestResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylist.id}&fields=services_id.*`);
    const junctionServices = junctionTestResponse.data.data || [];
    console.log(`📊 Junction query results: ${junctionServices.length}`);
    
    const testService = junctionServices.find(j => j.services_id && j.services_id.id === service.id);
    if (testService) {
      console.log(`✅ Test service found via junction: ${testService.services_id.name}`);
    } else {
      console.log('❌ Test service not found via junction');
      console.log('Available services:', junctionServices.map(j => j.services_id ? j.services_id.name : 'null'));
    }
    
    // Test retrieval via direct relation
    console.log('🔍 Testing retrieval via direct relation...');
    const directTestResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?filter[id][_eq]=${stylist.id}&fields=services.services_id.*`);
    const directServices = directTestResponse.data.data[0]?.services || [];
    console.log(`📊 Direct relation results: ${directServices.length}`);
    
    const directTestService = directServices.find(s => s.services_id && s.services_id.id === service.id);
    if (directTestService) {
      console.log(`✅ Test service found via direct relation: ${directTestService.services_id.name}`);
    } else {
      console.log('❌ Test service not found via direct relation');
      console.log('Available services:', directServices.map(s => s.services_id ? s.services_id.name : 'null'));
    }
    
    // Cleanup
    console.log('🧹 Cleaning up test service...');
    try {
      await makeRequest(`${DIRECTUS_URL}/items/services/${service.id}`, { method: 'DELETE' });
      console.log('✅ Test service deleted');
    } catch (error) {
      console.log('⚠️ Could not delete test service:', error.message);
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Fix failed:', error.message);
    return false;
  }
}

fixJunctionTable().catch(console.error);
