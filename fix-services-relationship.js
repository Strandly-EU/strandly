#!/usr/bin/env node

/**
 * Fix Services Relationship
 * This script fixes the M2M relationship between stylist_profiles and services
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

async function fixServicesRelationship() {
  console.log('🔧 Fixing Services Relationship...\n');

  try {
    // Step 1: Update the stylist_profiles.services field to properly reference the junction table
    console.log('1️⃣ Updating stylist_profiles.services field...');
    
    const updateFieldResponse = await makeRequest(`${DIRECTUS_URL}/fields/stylist_profiles/services`, {
      method: 'PATCH',
      body: JSON.stringify({
        meta: {
          junction_field: 'services_id',
          junction_table: 'stylist_profiles_services',
          one_field: 'stylist_profiles_id',
          one_collection_field: 'stylist_profiles_id',
          one_allowed_collections: ['stylist_profiles'],
          many_collection: 'services',
          many_collection_field: 'id',
          many_field: 'stylist_profiles',
          many_junction_field: 'stylist_profiles_id',
          many_junction_table: 'stylist_profiles_services'
        }
      })
    });

    if (updateFieldResponse.status === 200) {
      console.log('✅ Updated stylist_profiles.services field');
    } else {
      console.log('⚠️ Field update response:', updateFieldResponse.status, updateFieldResponse.data);
    }

    // Step 2: Create the reverse relationship on services collection
    console.log('\n2️⃣ Creating reverse relationship on services collection...');
    
    const createRelationResponse = await makeRequest(`${DIRECTUS_URL}/relations`, {
      method: 'POST',
      body: JSON.stringify({
        collection: 'services',
        field: 'stylist_profiles',
        related_collection: 'stylist_profiles',
        schema: {
          on_delete: 'SET NULL'
        },
        meta: {
          one_field: 'services',
          junction_field: 'services_id',
          junction_table: 'stylist_profiles_services',
          many_collection: 'stylist_profiles',
          many_field: 'services',
          many_junction_field: 'stylist_profiles_id',
          many_junction_table: 'stylist_profiles_services',
          one_collection_field: 'services_id',
          one_allowed_collections: ['services']
        }
      })
    });

    if (createRelationResponse.status === 200) {
      console.log('✅ Created reverse relationship on services');
    } else {
      console.log('⚠️ Relation creation response:', createRelationResponse.status, createRelationResponse.data);
    }

    // Step 3: Test the relationship
    console.log('\n3️⃣ Testing the relationship...');
    
    const testResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?fields=*,services.services_id.*&limit=1`);
    
    if (testResponse.status === 200) {
      const stylist = testResponse.data.data?.[0];
      if (stylist && stylist.services) {
        console.log('✅ Relationship working! Found services:', stylist.services.length);
        console.log('Sample service:', stylist.services[0]?.services_id);
      } else {
        console.log('⚠️ No services found in relationship');
      }
    } else {
      console.log('❌ Test failed:', testResponse.status, testResponse.data);
    }

    // Step 4: Clean up any orphaned junction records
    console.log('\n4️⃣ Cleaning up orphaned junction records...');
    
    const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[services_id][_null]=true`);
    
    if (junctionResponse.status === 200 && junctionResponse.data.data?.length > 0) {
      console.log(`Found ${junctionResponse.data.data.length} orphaned records`);
      
      for (const record of junctionResponse.data.data) {
        await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services/${record.id}`, {
          method: 'DELETE'
        });
      }
      
      console.log('✅ Cleaned up orphaned records');
    } else {
      console.log('✅ No orphaned records found');
    }

    console.log('\n🎉 Services relationship fix completed!');
    console.log('\nNext steps:');
    console.log('1. Test the service management in your frontend');
    console.log('2. Verify services appear in stylist profiles');
    console.log('3. Test adding/removing services from stylists');

  } catch (error) {
    console.error('❌ Error fixing services relationship:', error);
  }
}

// Run the fix
fixServicesRelationship();
