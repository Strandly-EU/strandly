#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testFieldTypes() {
  try {
    console.log('🔍 Testing field types and search methods...');
    
    // Get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const stylists = await stylistsResponse.json();
    const testStylist = stylists.data[0];
    
    console.log('🎯 Test stylist:', testStylist.business_name);
    console.log('🎯 Clerk ID:', testStylist.clerk_user_id);
    console.log('🎯 Clerk ID type:', typeof testStylist.clerk_user_id);
    
    // Try different search methods
    console.log('\n📡 Testing different search methods...');
    
    // Method 1: Exact match
    console.log('\n1. Exact match search:');
    const exactResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_eq]=${testStylist.clerk_user_id}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    const exactResults = await exactResponse.json();
    console.log(`   Results: ${exactResults.data.length}`);
    
    // Method 2: Contains search
    console.log('\n2. Contains search:');
    const containsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_contains]=${testStylist.clerk_user_id}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    const containsResults = await containsResponse.json();
    console.log(`   Results: ${containsResults.data.length}`);
    
    // Method 3: Like search
    console.log('\n3. Like search:');
    const likeResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_like]=${testStylist.clerk_user_id}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    const likeResults = await likeResponse.json();
    console.log(`   Results: ${likeResults.data.length}`);
    
    // Method 4: Get all and filter client-side
    console.log('\n4. Client-side filtering:');
    const allResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?limit=10`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    const allResults = await allResponse.json();
    const filtered = allResults.data.filter(s => s.clerk_user_id === testStylist.clerk_user_id);
    console.log(`   Results: ${filtered.length}`);
    
    // If we found results with client-side filtering, test the update
    if (filtered.length > 0) {
      console.log('\n📡 Testing update with found stylist...');
      const foundStylist = filtered[0];
      
      const testHeadline = 'Professional Hair Stylist & Color Specialist';
      const defaultAvailability = {
        monday: { start: "08:00", end: "17:00", closed: false },
        tuesday: { start: "08:00", end: "17:00", closed: false },
        wednesday: { start: "08:00", end: "17:00", closed: false },
        thursday: { start: "08:00", end: "17:00", closed: false },
        friday: { start: "08:00", end: "17:00", closed: false },
        saturday: { start: "10:00", end: "16:00", closed: true },
        sunday: { start: "10:00", end: "16:00", closed: true }
      };
      
      const updateResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles/${foundStylist.id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          headline: testHeadline,
          availability: defaultAvailability
        })
      });
      
      if (updateResponse.ok) {
        const updated = await updateResponse.json();
        console.log('✅ Update successful!');
        console.log('📋 New headline:', updated.data.headline);
        console.log('📋 New availability:', updated.data.availability ? 'Set' : 'Not set');
      } else {
        const errorText = await updateResponse.text();
        console.log('❌ Update failed:', errorText);
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testFieldTypes();
