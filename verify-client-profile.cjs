#!/usr/bin/env node

/**
 * Verify Client Profile Creation
 * Checks that testclient@gmail.com was created with proper fields
 */

const { createDirectus, rest, readItems, staticToken } = require('@directus/sdk');

const directus = createDirectus('https://strandly.onrender.com')
  .with(rest())
  .with(staticToken('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'));

async function verifyClientProfile() {
  try {
    console.log('🔍 Looking for testclient@gmail.com user...');
    
    // Find the user by email
    const users = await directus.request(readItems('user_profiles', {
      filter: {
        email: {
          _eq: 'testclient@gmail.com'
        }
      },
      fields: ['id', 'email', 'first_name', 'last_name', 'user_type', 'clerk_user_id', 'status']
    }));

    if (users.length === 0) {
      console.log('❌ No user found with email testclient@gmail.com');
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

    // Check if there's a client profile
    const clientProfiles = await directus.request(readItems('client_profiles', {
      filter: {
        clerk_user_id: {
          _eq: user.clerk_user_id
        }
      },
      fields: [
        'id', 'first_name', 'last_name', 'email', 'phone_number', 
        'user_type', 'display_name', 'phone_number_direct', 
        'total_bookings', 'total_spent', 'preferences'
      ]
    }));

    if (clientProfiles.length > 0) {
      const profile = clientProfiles[0];
      console.log('✅ Client profile found with fields:');
      console.log('  📝 Basic Info:', {
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: profile.email,
        user_type: profile.user_type,
        display_name: profile.display_name
      });
      console.log('  📞 Contact Info:', {
        phone_number: profile.phone_number,
        phone_number_direct: profile.phone_number_direct
      });
      console.log('  📊 Stats:', {
        total_bookings: profile.total_bookings,
        total_spent: profile.total_spent
      });
      console.log('  ⚙️ Preferences:', profile.preferences);
    } else {
      console.log('❌ No client profile found for this user');
    }

    console.log('\n🎉 Client profile verification complete!');

  } catch (error) {
    console.error('❌ Error verifying client profile:', error);
  }
}

verifyClientProfile();
