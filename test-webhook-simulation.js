#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testWebhookSimulation() {
  try {
    console.log('🔍 Testing webhook simulation for headline and availability...');
    
    // Get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const stylists = await stylistsResponse.json();
    const currentStylist = stylists.data[0];
    
    console.log('🎯 Current stylist ID:', currentStylist.id);
    console.log('🎯 Stylist Clerk ID:', currentStylist.clerk_user_id);
    console.log('🎯 Current Headline:', currentStylist.headline || 'Not set');
    console.log('🎯 Current Availability:', currentStylist.availability ? 'Set' : 'Not set');
    
    // Test the setupDefaultBusinessHours function logic
    console.log('\n📡 Testing availability setup logic...');
    const clerkId = currentStylist.clerk_user_id;
    
    // Find stylist profile by clerk_user_id (simulating webhook logic)
    const stylistProfilesResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (stylistProfilesResponse.ok) {
      const stylistProfiles = await stylistProfilesResponse.json();
      console.log('📋 Found stylist profiles:', stylistProfiles.data.length);
      
      if (stylistProfiles.data.length > 0) {
        const stylistProfile = stylistProfiles.data[0];
        console.log('📋 Stylist profile ID:', stylistProfile.id);
        
        // Test updating both headline and availability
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
        
        console.log('\n📡 Testing combined update (headline + availability)...');
        const updateResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles/${stylistProfile.id}`, {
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
          console.log('✅ Combined update successful!');
          console.log('📋 New headline:', updated.data.headline);
          console.log('📋 New availability:', updated.data.availability ? 'Set' : 'Not set');
          
          if (updated.data.headline === testHeadline && updated.data.availability) {
            console.log('✅ Both headline and availability are working correctly!');
          } else {
            console.log('❌ One or both fields failed to update');
          }
        } else {
          const errorText = await updateResponse.text();
          console.log('❌ Combined update failed:', errorText);
        }
      } else {
        console.log('❌ No stylist profile found for clerk ID');
      }
    } else {
      const errorText = await stylistProfilesResponse.text();
      console.log('❌ Failed to fetch stylist profiles:', errorText);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testWebhookSimulation();
