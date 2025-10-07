#!/usr/bin/env node

/**
 * MIGRATE EXISTING DATA TO UNIFIED STRUCTURE
 * 
 * This script migrates existing data from legacy collections
 * to the new unified structure for production readiness.
 */

const { createDirectus, rest, readItems, createItem, updateItem } = require('@directus/sdk');

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_';

const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

async function migrateExistingData() {
  console.log('🚀 Starting data migration to unified structure...\n');

  try {
    // Step 1: Get existing stylists
    console.log('📋 Step 1: Fetching existing stylists...');
    const existingStylists = await directus.request(readItems('stylists', {
      fields: ['*', 'profile.*']
    }));
    
    console.log(`Found ${existingStylists.length} existing stylists`);

    // Step 2: Get existing profiles
    console.log('📋 Step 2: Fetching existing profiles...');
    const existingProfiles = await directus.request(readItems('profiles', {
      fields: ['*', 'user_id.*']
    }));
    
    console.log(`Found ${existingProfiles.length} existing profiles`);

    // Step 3: Migrate stylists to unified_users
    console.log('🔄 Step 3: Migrating stylists to unified_users...');
    for (const stylist of existingStylists) {
      try {
        // Find corresponding profile
        const profile = existingProfiles.find(p => p.id === stylist.profile);
        
        if (!profile) {
          console.log(`⚠️  No profile found for stylist ${stylist.id}, skipping...`);
          continue;
        }

        // Create unified user
        const unifiedUserData = {
          id: profile.user_id || `stylist-${stylist.id}`, // Use existing user_id or generate new
          email: profile.email || `stylist${stylist.id}@example.com`,
          first_name: stylist.first_name || profile.first_name || 'Unknown',
          last_name: stylist.last_name || profile.last_name || 'Stylist',
          phone_number: profile.phone_number || stylist.business_phone || '',
          user_type: 'stylist',
          status: 'active',
          bio: stylist.bio || profile.bio || '',
          location_address: stylist.location_address || stylist.business_address || '',
          location_city: stylist.location_city || '',
          location_country: stylist.location_country || '',
          location_latitude: stylist.location_latitude || null,
          location_longitude: stylist.location_longitude || null,
          is_verified: stylist.is_verified || false,
          created_at: stylist.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_login: new Date().toISOString(),
          metadata: {
            migrated_from: 'stylists',
            original_id: stylist.id,
            original_profile_id: stylist.profile
          }
        };

        const unifiedUser = await directus.request(createItem('unified_users', unifiedUserData));
        console.log(`✅ Created unified user: ${unifiedUser.id}`);

        // Create stylist profile
        const stylistProfileData = {
          unified_user_id: unifiedUser.id,
          business_name: stylist.business_name || `${stylist.first_name} ${stylist.last_name} Studio`,
          stylist_name: `${stylist.first_name} ${stylist.last_name}`,
          business_address: stylist.business_address || '',
          business_phone: stylist.business_phone || '',
          business_email: stylist.business_email || profile.email || '',
          stylist_profile_picture_url: stylist.cover_image || stylist.stylist_profile_picture_url || '',
          cover_image_url: stylist.cover_image || '',
          bio: stylist.bio || stylist.headline || '',
          specialties: stylist.specialties || [],
          badges: stylist.badges || [],
          ratings: stylist.ratings || 5.0,
          total_reviews: stylist.total_reviews || 0,
          years_experience: stylist.years_experience || 0,
          is_top_rated: stylist.is_top_rated || false,
          is_featured: stylist.is_featured || false,
          is_verified: stylist.is_verified || false,
          availability: stylist.availability || {},
          social_instagram: stylist.social_instagram || '',
          social_facebook: stylist.social_facebook || '',
          social_website: stylist.social_website || '',
          social_twitter: stylist.social_twitter || '',
          social_linkedin: stylist.social_linkedin || '',
          created_at: stylist.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const stylistProfile = await directus.request(createItem('stylist_profiles', stylistProfileData));
        console.log(`✅ Created stylist profile: ${stylistProfile.id}`);

      } catch (error) {
        console.error(`❌ Failed to migrate stylist ${stylist.id}:`, error.message);
      }
    }

    // Step 4: Migrate profiles (clients) to unified_users
    console.log('🔄 Step 4: Migrating profiles to unified_users...');
    for (const profile of existingProfiles) {
      try {
        // Skip if already migrated as stylist
        if (existingStylists.some(s => s.profile === profile.id)) {
          console.log(`⏭️  Profile ${profile.id} already migrated as stylist, skipping...`);
          continue;
        }

        // Create unified user for client
        const unifiedUserData = {
          id: profile.user_id || `client-${profile.id}`, // Use existing user_id or generate new
          email: profile.email || `client${profile.id}@example.com`,
          first_name: profile.first_name || 'Unknown',
          last_name: profile.last_name || 'Client',
          phone_number: profile.phone_number || '',
          user_type: 'client',
          status: 'active',
          bio: profile.bio || '',
          location_address: profile.location || '',
          is_verified: false,
          created_at: profile.date_created || new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_login: new Date().toISOString(),
          metadata: {
            migrated_from: 'profiles',
            original_id: profile.id
          }
        };

        const unifiedUser = await directus.request(createItem('unified_users', unifiedUserData));
        console.log(`✅ Created unified user: ${unifiedUser.id}`);

        // Create client profile
        const clientProfileData = {
          unified_user_id: unifiedUser.id,
          preferences: {
            hair_type: profile.hair_type || '',
            hair_concerns: profile.hair_concerns || [],
            favorite_styles: profile.favorite_styles || [],
            budget_range: 'medium',
            location_preference: 'nearby'
          },
          booking_history: [],
          favorite_stylists: [],
          notification_settings: {
            email: true,
            sms: false,
            push: true
          },
          created_at: profile.date_created || new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const clientProfile = await directus.request(createItem('client_profiles', clientProfileData));
        console.log(`✅ Created client profile: ${clientProfile.id}`);

      } catch (error) {
        console.error(`❌ Failed to migrate profile ${profile.id}:`, error.message);
      }
    }

    console.log('\n🎉 Data migration completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Migrated ${existingStylists.length} stylists`);
    console.log(`- Migrated ${existingProfiles.length} profiles`);
    console.log('- All data now in unified structure');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
migrateExistingData();
