#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function fixExistingUser() {
  try {
    console.log('🔧 Fixing existing user data...');
    
    const clerkId = 'user_34Pp0wzAjGu3hhHZfhTn790xA95';
    
    // 1. Fix user profile - change user_type from 'client' to 'stylist'
    console.log('\n📡 Step 1: Fixing user profile user_type...');
    const userProfilesResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles?filter[clerk_user_id][_contains]=${clerkId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (userProfilesResponse.ok) {
      const userProfiles = await userProfilesResponse.json();
      if (userProfiles.data.length > 0) {
        const userProfile = userProfiles.data[0];
        console.log(`Found user profile: ${userProfile.id}, current type: ${userProfile.user_type}`);
        
        // Update user type to stylist
        const updateUserResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles/${userProfile.id}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_type: 'stylist'
          })
        });
        
        if (updateUserResponse.ok) {
          console.log('✅ User profile updated to stylist');
        } else {
          const errorText = await updateUserResponse.text();
          console.log('❌ Failed to update user profile:', errorText);
        }
      }
    }
    
    // 2. Fix stylist profile - add headline and availability
    console.log('\n📡 Step 2: Fixing stylist profile...');
    const stylistProfilesResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_contains]=${clerkId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (stylistProfilesResponse.ok) {
      const stylistProfiles = await stylistProfilesResponse.json();
      if (stylistProfiles.data.length > 0) {
        const stylistProfile = stylistProfiles.data[0];
        console.log(`Found stylist profile: ${stylistProfile.id}`);
        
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
        
        // Update stylist profile with headline and availability
        const updateStylistResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles/${stylistProfile.id}`, {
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
        
        if (updateStylistResponse.ok) {
          const updated = await updateStylistResponse.json();
          console.log('✅ Stylist profile updated successfully!');
          console.log('📋 New headline:', updated.data.headline);
          console.log('📋 New availability:', updated.data.availability ? 'Set' : 'Not set');
        } else {
          const errorText = await updateStylistResponse.text();
          console.log('❌ Failed to update stylist profile:', errorText);
        }
      }
    }
    
    // 3. Verify the fixes
    console.log('\n📡 Step 3: Verifying fixes...');
    const verifyUserResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles?filter[clerk_user_id][_contains]=${clerkId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const verifyStylistResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_contains]=${clerkId}`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (verifyUserResponse.ok && verifyStylistResponse.ok) {
      const userData = await verifyUserResponse.json();
      const stylistData = await verifyStylistResponse.json();
      
      console.log('\n📋 Final verification:');
      console.log(`User type: ${userData.data[0]?.user_type}`);
      console.log(`Stylist headline: ${stylistData.data[0]?.headline}`);
      console.log(`Stylist availability: ${stylistData.data[0]?.availability ? 'Set' : 'Not set'}`);
      
      if (userData.data[0]?.user_type === 'stylist' && 
          stylistData.data[0]?.headline && 
          stylistData.data[0]?.availability) {
        console.log('\n🎉 SUCCESS! All fixes applied successfully!');
      } else {
        console.log('\n❌ Some fixes may not have been applied correctly');
      }
    }
    
  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}

// Run the fix
fixExistingUser();
