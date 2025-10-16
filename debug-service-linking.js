#!/usr/bin/env node

/**
 * Debug Service Linking Test
 * Focused test to debug the service linking issue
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

async function debugServiceLinking() {
  console.log('🔍 Debugging Service Linking...');
  
  try {
    // Step 1: Get a stylist
    console.log('📋 Getting test stylist...');
    const stylistsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?limit=1`);
    const stylist = stylistsResponse.data.data[0];
    console.log(`✅ Using stylist: ${stylist.business_name} (ID: ${stylist.id})`);
    
    // Step 2: Create a service
    console.log('📝 Creating test service...');
    const serviceData = {
      name: 'Debug Test Service',
      description: 'Service for debugging linking',
      price: '50.00',
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: 60,
      is_active: true,
      buffer_time_after: 10,
      requires_confirmation: false,
      display_order: 1
    };
    
    const createResponse = await makeRequest(`${DIRECTUS_URL}/items/services`, {
      method: 'POST',
      body: serviceData
    });
    
    const service = createResponse.data.data;
    console.log(`✅ Service created: ${service.name} (ID: ${service.id})`);
    
    // Step 3: Check current links for this stylist
    console.log('🔍 Checking current links for stylist...');
    const currentLinksResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylist.id}`);
    const currentLinks = currentLinksResponse.data.data || [];
    console.log(`📊 Current links: ${currentLinks.length}`);
    currentLinks.forEach(link => {
      console.log(`  - Link ID: ${link.id}, Service ID: ${link.services_id}`);
    });
    
    // Step 4: Create the link
    console.log('🔗 Creating service link...');
    const linkData = {
      stylist_profiles_id: stylist.id,
      services_id: service.id
    };
    
    const linkResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      body: linkData
    });
    
    console.log(`✅ Link response status: ${linkResponse.status}`);
    console.log(`✅ Link created:`, linkResponse.data);
    
    // Step 5: Verify the link was created
    console.log('🔍 Verifying link was created...');
    const verifyLinksResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylist.id}`);
    const verifyLinks = verifyLinksResponse.data.data || [];
    console.log(`📊 Links after creation: ${verifyLinks.length}`);
    
    const newLink = verifyLinks.find(link => link.services_id === service.id);
    if (newLink) {
      console.log(`✅ Link verified: ${newLink.id} -> Service ${service.id}`);
    } else {
      console.log('❌ Link not found in verification');
      console.log('Available service IDs in links:', verifyLinks.map(l => l.services_id));
    }
    
    // Step 6: Test junction table query with fields
    console.log('🔍 Testing junction table query with fields...');
    const junctionWithFieldsResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylist.id}&fields=services_id.*`);
    const junctionWithFields = junctionWithFieldsResponse.data.data || [];
    console.log(`📊 Junction query with fields: ${junctionWithFields.length} results`);
    
    junctionWithFields.forEach(junction => {
      if (junction.services_id) {
        console.log(`  - Service: ${junction.services_id.name} (ID: ${junction.services_id.id})`);
      } else {
        console.log(`  - Service: null`);
      }
    });
    
    // Step 7: Test direct relation query
    console.log('🔍 Testing direct relation query...');
    const directRelationResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?filter[id][_eq]=${stylist.id}&fields=services.services_id.*`);
    const directRelation = directRelationResponse.data.data[0];
    const directServices = directRelation?.services || [];
    console.log(`📊 Direct relation query: ${directServices.length} results`);
    
    directServices.forEach(serviceRel => {
      if (serviceRel.services_id) {
        console.log(`  - Service: ${serviceRel.services_id.name} (ID: ${serviceRel.services_id.id})`);
      } else {
        console.log(`  - Service: null`);
      }
    });
    
    // Step 8: Cleanup
    console.log('🧹 Cleaning up...');
    try {
      await makeRequest(`${DIRECTUS_URL}/items/services/${service.id}`, { method: 'DELETE' });
      console.log('✅ Service deleted');
    } catch (error) {
      console.log('⚠️ Could not delete service:', error.message);
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Debug failed:', error.message);
    return false;
  }
}

debugServiceLinking().catch(console.error);
