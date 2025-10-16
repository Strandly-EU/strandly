#!/usr/bin/env node

/**
 * Test Service Display
 * Check what services are being returned for stylists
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

async function testServiceDisplay() {
  console.log('🔍 Testing Service Display...\n');

  try {
    // Test 1: Get stylists with services
    console.log('1️⃣ Fetching stylists with services...');
    const stylistsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?fields=*,user_id.*,services.services_id.*&limit=3`);
    
    if (stylistsResponse.status === 200) {
      const stylists = stylistsResponse.data.data || [];
      console.log(`✅ Found ${stylists.length} stylists`);
      
      stylists.forEach((stylist, index) => {
        console.log(`\n👤 Stylist ${index + 1}:`);
        console.log(`   ID: ${stylist.id}`);
        console.log(`   Name: ${stylist.business_name || stylist.first_name || 'No name'}`);
        console.log(`   Services Count: ${stylist.services?.length || 0}`);
        
        if (stylist.services && stylist.services.length > 0) {
          console.log('   🛠️ Services:');
          stylist.services.forEach((service, sIndex) => {
            const serviceData = service.services_id;
            if (serviceData) {
              console.log(`     ${sIndex + 1}. ${serviceData.name} - €${serviceData.price} (${serviceData.duration_minutes}min)`);
            } else {
              console.log(`     ${sIndex + 1}. [NULL SERVICE DATA]`);
            }
          });
        } else {
          console.log('   ❌ No services found');
        }
      });
    } else {
      console.log('❌ Failed to fetch stylists:', stylistsResponse.status, stylistsResponse.data);
    }

    // Test 2: Check junction table directly
    console.log('\n2️⃣ Checking junction table...');
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?fields=*,stylist_profiles_id.*,services_id.*&limit=5`);
    
    if (junctionResponse.status === 200) {
      const junctions = junctionResponse.data.data || [];
      console.log(`✅ Found ${junctions.length} junction records`);
      
      junctions.forEach((junction, index) => {
        console.log(`\n🔗 Junction ${index + 1}:`);
        console.log(`   Stylist ID: ${junction.stylist_profiles_id}`);
        console.log(`   Service ID: ${junction.services_id}`);
        console.log(`   Service Data: ${junction.services_id ? 'Present' : 'NULL'}`);
        
        if (junction.services_id) {
          console.log(`   Service Name: ${junction.services_id.name || 'No name'}`);
          console.log(`   Service Price: €${junction.services_id.price || 'No price'}`);
        }
      });
    } else {
      console.log('❌ Failed to fetch junction data:', junctionResponse.status, junctionResponse.data);
    }

    // Test 3: Check individual stylist services
    console.log('\n3️⃣ Testing individual stylist service fetch...');
    if (stylistsResponse.status === 200 && stylistsResponse.data.data.length > 0) {
      const firstStylist = stylistsResponse.data.data[0];
      const stylistId = firstStylist.id;
      
      const servicesResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`);
      
      if (servicesResponse.status === 200) {
        const services = servicesResponse.data.data || [];
        console.log(`✅ Direct service fetch for stylist ${stylistId}: ${services.length} services`);
        
        services.forEach((service, index) => {
          const serviceData = service.services_id;
          if (serviceData) {
            console.log(`   ${index + 1}. ${serviceData.name} - €${serviceData.price}`);
          } else {
            console.log(`   ${index + 1}. [NULL SERVICE DATA]`);
          }
        });
      } else {
        console.log('❌ Failed to fetch individual services:', servicesResponse.status, servicesResponse.data);
      }
    }

    console.log('\n🎯 Service Display Test Complete!');
    console.log('\nKey Findings:');
    console.log('- Check if services are being fetched correctly');
    console.log('- Verify junction table data integrity');
    console.log('- Ensure service data is not null in responses');

  } catch (error) {
    console.error('❌ Error testing service display:', error);
  }
}

// Run the test
testServiceDisplay();
