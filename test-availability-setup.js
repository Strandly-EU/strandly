#!/usr/bin/env node

import { createDirectus, rest, readItems, updateItem, authentication } from '@directus/sdk';

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

// Create Directus client
const directus = createDirectus(DIRECTUS_URL).with(rest()).with(authentication());

async function testAvailabilitySetup() {
  try {
    console.log('🧪 Testing availability setup function...');
    
    const clerkId = 'test_user_debug';
    const numericUserId = 3250; // From the API response
    
    console.log(`🔄 Setting up default business hours for stylist: ${clerkId} (User ID: ${numericUserId})`);
    
    // Set up default availability (8-5 weekdays) in the stylist_profiles.availability field
    const defaultAvailability = {
      monday: { start: "08:00", end: "17:00", closed: false },
      tuesday: { start: "08:00", end: "17:00", closed: false },
      wednesday: { start: "08:00", end: "17:00", closed: false },
      thursday: { start: "08:00", end: "17:00", closed: false },
      friday: { start: "08:00", end: "17:00", closed: false },
      saturday: { start: "10:00", end: "16:00", closed: true },
      sunday: { start: "10:00", end: "16:00", closed: true }
    };
    
    console.log(`📋 Default availability data:`, defaultAvailability);
    
    // Find the stylist profile by clerk_user_id
    console.log(`🔍 Searching for stylist profile with clerk_user_id: ${clerkId}`);
    const stylistProfiles = await directus.request(readItems('stylist_profiles', {
      filter: { clerk_user_id: { _contains: clerkId } }
    }));
    
    console.log(`📊 Found ${stylistProfiles?.length || 0} stylist profiles`);
    console.log(`📋 Stylist profiles:`, stylistProfiles);
    
    if (stylistProfiles && stylistProfiles.length > 0) {
      const stylistProfile = stylistProfiles[0];
      console.log(`✅ Found stylist profile: ${stylistProfile.id}`);
      
      // Update the stylist profile with default availability
      console.log(`🔄 Updating stylist profile ${stylistProfile.id} with availability...`);
      const updateResult = await directus.request(updateItem('stylist_profiles', stylistProfile.id, {
        availability: defaultAvailability
      }));
      
      console.log(`✅ Update result:`, updateResult);
      console.log(`✅ Default availability (8-5 weekdays) set up for stylist: ${clerkId} (Profile ID: ${stylistProfile.id})`);
    } else {
      console.warn(`⚠️ No stylist profile found for clerk ID: ${clerkId}`);
    }
  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('❌ Error details:', error.message);
    console.error('❌ Error stack:', error.stack);
  }
}

// Run the test
testAvailabilitySetup();
