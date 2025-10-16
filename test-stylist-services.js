#!/usr/bin/env node

/**
 * Test Stylist Services
 * Test the specific stylists that have services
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
          const response = JSON.parse(data);
          resolve({ status: res.statusCode, data: response });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

async function testStylistServices() {
  console.log('🔍 Testing Stylist Services...\n');

  const stylistIds = [30, 34, 462]; // Known stylists with services

  for (const stylistId of stylistIds) {
    console.log(`\n👤 Testing Stylist ${stylistId}:`);
    
    // Test 1: Get stylist with services via M2M relationship
    console.log('  1️⃣ M2M relationship query...');
    const m2mResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?filter[id][_eq]=${stylistId}&fields=*,services.services_id.*`);
    
    if (m2mResponse.status === 200) {
      const stylist = m2mResponse.data.data?.[0];
      if (stylist) {
        console.log(`     Name: ${stylist.business_name || stylist.first_name || 'No name'}`);
        console.log(`     Services via M2M: ${stylist.services?.length || 0}`);
        if (stylist.services && stylist.services.length > 0) {
          stylist.services.forEach((service, index) => {
            const serviceData = service.services_id;
            if (serviceData) {
              console.log(`       ${index + 1}. ${serviceData.name} - €${serviceData.price}`);
            } else {
              console.log(`       ${index + 1}. [NULL SERVICE DATA]`);
            }
          });
        }
      } else {
        console.log('     ❌ Stylist not found');
      }
    } else {
      console.log('     ❌ M2M query failed:', m2mResponse.status);
    }

    // Test 2: Get services via junction table
    console.log('  2️⃣ Junction table query...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`);
    
    if (junctionResponse.status === 200) {
      const services = junctionResponse.data.data || [];
      console.log(`     Services via junction: ${services.length}`);
      services.forEach((service, index) => {
        const serviceData = service.services_id;
        if (serviceData) {
          console.log(`       ${index + 1}. ${serviceData.name} - €${serviceData.price}`);
        } else {
          console.log(`       ${index + 1}. [NULL SERVICE DATA]`);
        }
      });
    } else {
      console.log('     ❌ Junction query failed:', junctionResponse.status);
    }

    // Test 3: Get stylist with all fields
    console.log('  3️⃣ Full stylist query...');
    const fullResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?filter[id][_eq]=${stylistId}&fields=*`);
    
    if (fullResponse.status === 200) {
      const stylist = fullResponse.data.data?.[0];
      if (stylist) {
        console.log(`     All fields available: ${Object.keys(stylist).join(', ')}`);
        console.log(`     Has services field: ${!!stylist.services}`);
        if (stylist.services) {
          console.log(`     Services field type: ${typeof stylist.services}`);
          console.log(`     Services field value:`, stylist.services);
        }
      }
    }
  }

  console.log('\n🎯 Test Complete!');
}

// Run the test
testStylistServices();
