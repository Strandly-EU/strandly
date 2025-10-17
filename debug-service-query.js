#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function debugServiceQuery() {
  try {
    console.log('🔍 Debugging service query...');
    
    // Get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const stylists = await stylistsResponse.json();
    const currentStylist = stylists.data[0];
    const stylistId = currentStylist.id;
    console.log('🎯 Current stylist ID:', stylistId);
    
    // Test different query approaches
    console.log('\n📡 Test 1: Basic junction table query');
    const basicQuery = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Basic query status:', basicQuery.status);
    if (basicQuery.ok) {
      const basicData = await basicQuery.json();
      console.log('Basic query result count:', basicData.data.length);
      console.log('Basic query result:', JSON.stringify(basicData, null, 2));
    }
    
    console.log('\n📡 Test 2: Junction table with service details');
    const detailedQuery = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Detailed query status:', detailedQuery.status);
    if (detailedQuery.ok) {
      const detailedData = await detailedQuery.json();
      console.log('Detailed query result count:', detailedData.data.length);
      console.log('Detailed query result:', JSON.stringify(detailedData, null, 2));
    }
    
    console.log('\n📡 Test 3: All junction table entries');
    const allJunctionsQuery = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?limit=10`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('All junctions query status:', allJunctionsQuery.status);
    if (allJunctionsQuery.ok) {
      const allJunctionsData = await allJunctionsQuery.json();
      console.log('All junctions count:', allJunctionsData.data.length);
      console.log('All junctions:', JSON.stringify(allJunctionsData.data, null, 2));
    }
    
    console.log('\n📡 Test 4: All services');
    const allServicesQuery = await fetch(`${DIRECTUS_URL}/items/services?limit=10`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('All services query status:', allServicesQuery.status);
    if (allServicesQuery.ok) {
      const allServicesData = await allServicesQuery.json();
      console.log('All services count:', allServicesData.data.length);
      console.log('All services:', JSON.stringify(allServicesData.data, null, 2));
    }
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

debugServiceQuery();


