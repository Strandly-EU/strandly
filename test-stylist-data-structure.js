#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testStylistDataStructure() {
  try {
    console.log('🔍 Testing stylist data structure...');
    
    // Get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=1&fields=id,clerk_user_id,business_name,first_name,last_name,phone_number,bio,headline,cover_image.*`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!stylistsResponse.ok) {
      console.error('❌ Failed to fetch stylist:', stylistsResponse.status);
      return;
    }
    
    const stylists = await stylistsResponse.json();
    const stylistProfile = stylists.data[0];
    console.log('📋 Stylist profile from API:', JSON.stringify(stylistProfile, null, 2));
    
    // Simulate the stylistData structure that would be created in useStylistData
    const stylistData = {
      stylist: stylistProfile,
      profile: {
        first_name: stylistProfile.first_name || '',
        last_name: stylistProfile.last_name || '',
        email: 'test@example.com',
        bio: stylistProfile.bio || '',
        headline: stylistProfile.headline || '',
        phone_number: stylistProfile.phone_number || ''
      }
    };
    
    console.log('\n📋 Simulated stylistData structure:', JSON.stringify(stylistData, null, 2));
    
    // Check if stylistData.stylist.id exists
    console.log('\n🔍 Checking stylistData.stylist.id:');
    console.log('  - stylistData.stylist:', stylistData.stylist);
    console.log('  - stylistData.stylist.id:', stylistData.stylist.id);
    console.log('  - Type of stylistData.stylist.id:', typeof stylistData.stylist.id);
    
    // Test the ServiceManagement guard clause
    if (!stylistData?.stylist?.id) {
      console.log('❌ ServiceManagement guard clause would trigger - stylistData.stylist.id is missing!');
    } else {
      console.log('✅ ServiceManagement guard clause would pass - stylistData.stylist.id exists');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testStylistDataStructure();


