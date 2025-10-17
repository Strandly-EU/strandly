#!/usr/bin/env node

/**
 * Check New User Creation
 * Verifies that collinsvictor1010+stylist@gmail.com was created correctly
 */

const { createDirectus, rest, readItems, staticToken } = require('@directus/sdk');

const directus = createDirectus('https://strandly.onrender.com')
  .with(rest())
  .with(staticToken('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'));

async function checkNewUser() {
  try {
    console.log('🔍 Looking for collinsvictor1010+stylist@gmail.com user...');
    
    // Find the user by email
    const users = await directus.request(readItems('user_profiles', {
      filter: {
        email: {
          _eq: 'collinsvictor1010+stylist@gmail.com'
        }
      },
      fields: ['id', 'email', 'first_name', 'last_name', 'user_type', 'clerk_user_id', 'status']
    }));

    if (users.length === 0) {
      console.log('❌ No user found with email collinsvictor1010+stylist@gmail.com');
      return;
    }

    const user = users[0];
    console.log('👤 Found user:', {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      user_type: user.user_type,
      clerk_user_id: user.clerk_user_id,
      status: user.status
    });

    // Check if there's a stylist profile
    const stylistProfiles = await directus.request(readItems('stylist_profiles', {
      filter: {
        clerk_user_id: {
          _eq: user.clerk_user_id
        }
      },
      fields: ['id', 'first_name', 'last_name', 'clerk_user_id', 'business_name', 'status']
    }));

    if (stylistProfiles.length > 0) {
      console.log('✅ Stylist profile found:', stylistProfiles[0]);
    } else {
      console.log('❌ No stylist profile found for this user');
    }

    console.log('\n🎉 User creation verification complete!');

  } catch (error) {
    console.error('❌ Error checking user:', error);
  }
}

checkNewUser();
