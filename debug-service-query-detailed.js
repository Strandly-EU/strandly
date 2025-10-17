#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function debugServiceQueryDetailed() {
  try {
    console.log('🔍 Debugging service query in detail...');
    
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
    
    // Test 1: Get all junction entries for this stylist
    console.log('\n📡 Test 1: All junction entries for this stylist');
    const allJunctionsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (allJunctionsResponse.ok) {
      const allJunctions = await allJunctionsResponse.json();
      console.log('Junction entries count:', allJunctions.data.length);
      console.log('Junction entries:', JSON.stringify(allJunctions.data, null, 2));
    } else {
      console.error('Failed to fetch junction entries:', allJunctionsResponse.status);
    }
    
    // Test 2: Get junction entries with service details
    console.log('\n📡 Test 2: Junction entries with service details');
    const detailedJunctionsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (detailedJunctionsResponse.ok) {
      const detailedJunctions = await detailedJunctionsResponse.json();
      console.log('Detailed junction entries count:', detailedJunctions.data.length);
      console.log('Detailed junction entries:', JSON.stringify(detailedJunctions.data, null, 2));
    } else {
      console.error('Failed to fetch detailed junction entries:', detailedJunctionsResponse.status);
    }
    
    // Test 3: Get all services to see what's available
    console.log('\n📡 Test 3: All services in the system');
    const allServicesResponse = await fetch(`${DIRECTUS_URL}/items/services?limit=10&sort=-date_created`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (allServicesResponse.ok) {
      const allServices = await allServicesResponse.json();
      console.log('All services count:', allServices.data.length);
      console.log('Recent services:');
      allServices.data.slice(0, 5).forEach((service, index) => {
        console.log(`  ${index + 1}. ID: ${service.id}, Name: ${service.name}, Created: ${service.date_created}`);
      });
    } else {
      console.error('Failed to fetch all services:', allServicesResponse.status);
    }
    
    // Test 4: Check if there are any junction entries with null stylist_profiles_id
    console.log('\n📡 Test 4: Junction entries with null stylist_profiles_id');
    const nullStylistResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_null]=true`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (nullStylistResponse.ok) {
      const nullStylist = await nullStylistResponse.json();
      console.log('Null stylist_profiles_id entries count:', nullStylist.data.length);
      if (nullStylist.data.length > 0) {
        console.log('Null stylist entries:', JSON.stringify(nullStylist.data, null, 2));
      }
    } else {
      console.error('Failed to fetch null stylist entries:', nullStylistResponse.status);
    }
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

debugServiceQueryDetailed();


