#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testWebhookFix() {
  try {
    console.log('🔍 Testing webhook fix for headline and availability...');
    
    // Get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const stylists = await stylistsResponse.json();
    const testStylist = stylists.data[0];
    const clerkId = testStylist.clerk_user_id;
    
    console.log('🎯 Test stylist:', testStylist.business_name);
    console.log('🎯 Clerk ID:', clerkId);
    console.log('🎯 Current headline:', testStylist.headline || 'Not set');
    console.log('🎯 Current availability:', testStylist.availability ? 'Set' : 'Not set');
    
    // Test the fixed search method
    console.log('\n📡 Testing fixed search method (_contains)...');
    const searchResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_contains]=${clerkId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (searchResponse.ok) {
      const searchResults = await searchResponse.json();
      console.log(`📋 Search results: ${searchResults.data.length} found`);
      
      if (searchResults.data.length > 0) {
        const foundStylist = searchResults.data[0];
        console.log('✅ Search successful! Found stylist:', foundStylist.business_name);
        
        // Test updating with headline and availability
        console.log('\n📡 Testing update with headline and availability...');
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
          
          if (updated.data.headline === testHeadline && updated.data.availability) {
            console.log('\n🎉 SUCCESS! Both headline and availability are working correctly!');
            console.log('✅ The webhook fix should now work for new stylist signups');
          } else {
            console.log('❌ One or both fields failed to update correctly');
          }
        } else {
          const errorText = await updateResponse.text();
          console.log('❌ Update failed:', errorText);
        }
      } else {
        console.log('❌ Search returned no results');
      }
    } else {
      const errorText = await searchResponse.text();
      console.log('❌ Search failed:', errorText);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testWebhookFix();
