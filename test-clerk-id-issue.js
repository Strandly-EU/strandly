#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testClerkIdIssue() {
  try {
    console.log('🔍 Investigating clerk_user_id issue...');
    
    // Get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=5`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const stylists = await stylistsResponse.json();
    console.log('📋 Recent stylists:');
    stylists.data.forEach((stylist, index) => {
      console.log(`  ${index + 1}. ID: ${stylist.id}, Clerk ID: "${stylist.clerk_user_id}", Name: ${stylist.business_name}`);
    });
    
    // Check if there are any stylists with clerk_user_id
    const stylistsWithClerkId = stylists.data.filter(s => s.clerk_user_id && s.clerk_user_id !== 'null');
    console.log(`\n📊 Stylists with valid clerk_user_id: ${stylistsWithClerkId.length}`);
    
    if (stylistsWithClerkId.length > 0) {
      const testStylist = stylistsWithClerkId[0];
      console.log(`\n🎯 Testing with stylist: ${testStylist.business_name}`);
      console.log(`🎯 Clerk ID: "${testStylist.clerk_user_id}"`);
      
      // Test searching by clerk_user_id
      console.log('\n📡 Testing search by clerk_user_id...');
      const searchResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_eq]=${testStylist.clerk_user_id}`, {
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (searchResponse.ok) {
        const searchResults = await searchResponse.json();
        console.log(`📋 Search results: ${searchResults.data.length} found`);
        
        if (searchResults.data.length > 0) {
          console.log('✅ Search by clerk_user_id works!');
          
          // Now test updating this stylist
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
          
          console.log('\n📡 Testing update with headline and availability...');
          const updateResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles/${testStylist.id}`, {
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
        } else {
          console.log('❌ Search by clerk_user_id returned no results');
        }
      } else {
        const errorText = await searchResponse.text();
        console.log('❌ Search failed:', errorText);
      }
    } else {
      console.log('❌ No stylists with valid clerk_user_id found');
      console.log('💡 This suggests the webhook is not setting clerk_user_id correctly');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testClerkIdIssue();
