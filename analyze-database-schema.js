#!/usr/bin/env node

/**
 * Database Schema Analysis Script
 * This script analyzes the database structure and relationships
 * 
 * Usage: node analyze-database-schema.js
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

async function analyzeSchema() {
  console.log('🔍 Analyzing Database Schema...\n');
  
  try {
    // Get collections
    console.log('📋 Fetching collections...');
    const collectionsResponse = await makeRequest(`${DIRECTUS_URL}/collections`);
    const collections = collectionsResponse.data?.data || [];
    
    console.log(`✅ Found ${collections.length} collections`);
    
    // Filter relevant collections
    const relevantCollections = collections.filter(c => 
      c.collection.includes('service') || 
      c.collection.includes('stylist') || 
      c.collection.includes('profile')
    );
    
    console.log('\n🎯 Relevant Collections:');
    relevantCollections.forEach(collection => {
      console.log(`- ${collection.collection} (${collection.schema ? 'Table' : 'View'})`);
    });
    
    // Analyze each relevant collection
    for (const collection of relevantCollections) {
      console.log(`\n📊 Analyzing ${collection.collection}...`);
      
      try {
        // Get fields
        const fieldsResponse = await makeRequest(`${DIRECTUS_URL}/fields/${collection.collection}`);
        const fields = fieldsResponse.data?.data || [];
        
        console.log(`  Fields (${fields.length}):`);
        fields.forEach(field => {
          const type = field.schema?.data_type || field.type || 'unknown';
          const nullable = field.schema?.is_nullable ? 'nullable' : 'required';
          const key = field.schema?.is_primary_key ? ' (PK)' : field.schema?.is_foreign_key ? ' (FK)' : '';
          console.log(`    - ${field.field}: ${type} (${nullable})${key}`);
        });
        
        // Get relations
        const relationsResponse = await makeRequest(`${DIRECTUS_URL}/relations?filter[collection][_eq]=${collection.collection}`);
        const relations = relationsResponse.data?.data || [];
        
        if (relations.length > 0) {
          console.log(`  Relations (${relations.length}):`);
          relations.forEach(relation => {
            console.log(`    - ${relation.field} -> ${relation.related_collection}.${relation.related_field}`);
            console.log(`      Type: ${relation.schema?.on_delete || 'unknown'} delete`);
          });
        }
        
        // Get sample data
        const sampleResponse = await makeRequest(`${DIRECTUS_URL}/items/${collection.collection}?limit=1`);
        const sampleData = sampleResponse.data?.data?.[0];
        
        if (sampleData) {
          console.log(`  Sample record keys: ${Object.keys(sampleData).join(', ')}`);
        }
        
      } catch (error) {
        console.log(`  ❌ Error analyzing ${collection.collection}: ${error.message}`);
      }
    }
    
    // Test specific service queries
    console.log('\n🧪 Testing Service Queries...');
    
    // Test 1: Direct services query
    try {
      const servicesResponse = await makeRequest(`${DIRECTUS_URL}/items/services?limit=1`);
      console.log(`✅ Services query: ${servicesResponse.status}`);
    } catch (error) {
      console.log(`❌ Services query failed: ${error.message}`);
    }
    
    // Test 2: Junction table query
    try {
      const junctionResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles_services?limit=1`);
      console.log(`✅ Junction table query: ${junctionResponse.status}`);
    } catch (error) {
      console.log(`❌ Junction table query failed: ${error.message}`);
    }
    
    // Test 3: Stylist with services
    try {
      const stylistResponse = await makeRequest(`${DIRECTUS_URL}/items/stylist_profiles?fields=*,services.services_id.*&limit=1`);
      console.log(`✅ Stylist with services query: ${stylistResponse.status}`);
    } catch (error) {
      console.log(`❌ Stylist with services query failed: ${error.message}`);
    }
    
  } catch (error) {
    console.error('❌ Failed to analyze schema:', error.message);
  }
}

analyzeSchema().catch(console.error);
