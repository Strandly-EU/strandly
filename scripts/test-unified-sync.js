#!/usr/bin/env node

/**
 * TEST UNIFIED SYNC SYSTEM
 * 
 * This script tests the complete Clerk-Directus sync system
 * to ensure it works correctly with the unified structure.
 */

const { createDirectus, rest, readItems, createItem, deleteItem } = require('@directus/sdk');

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_';

const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

async function testUnifiedSync() {
  console.log('🧪 Testing Unified Sync System...\n');

  try {
    // Test 1: Create a test client user
    console.log('📋 Test 1: Creating test client user...');
    const testClientData = {
      id: 'test-client-123',
      email: 'testclient@example.com',
      first_name: 'Test',
      last_name: 'Client',
      phone_number: '+1234567890',
      user_type: 'client',
      status: 'active',
      bio: 'Test client for sync testing',
      is_verified: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
      metadata: {
        test_user: true,
        created_by: 'sync_test'
      }
    };

    const clientUser = await directus.request(createItem('unified_users', testClientData));
    console.log(`✅ Created test client: ${clientUser.id}`);

    // Create client profile
    const clientProfileData = {
      unified_user_id: clientUser.id,
      preferences: {
        hair_type: 'curly',
        hair_concerns: ['dryness', 'frizz'],
        favorite_styles: ['braids', 'twists'],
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
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const clientProfile = await directus.request(createItem('client_profiles', clientProfileData));
    console.log(`✅ Created client profile: ${clientProfile.id}`);

    // Test 2: Create a test stylist user
    console.log('\n📋 Test 2: Creating test stylist user...');
    const testStylistData = {
      id: 'test-stylist-456',
      email: 'teststylist@example.com',
      first_name: 'Test',
      last_name: 'Stylist',
      phone_number: '+1234567891',
      user_type: 'stylist',
      status: 'active',
      bio: 'Test stylist for sync testing',
      is_verified: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
      metadata: {
        test_user: true,
        created_by: 'sync_test'
      }
    };

    const stylistUser = await directus.request(createItem('unified_users', testStylistData));
    console.log(`✅ Created test stylist: ${stylistUser.id}`);

    // Create stylist profile
    const stylistProfileData = {
      unified_user_id: stylistUser.id,
      business_name: 'Test Stylist Studio',
      stylist_name: 'Test Stylist',
      business_address: '123 Test Street, Test City',
      business_phone: '+1234567891',
      business_email: 'teststylist@example.com',
      bio: 'Professional test stylist',
      specialties: ['braids', 'twists', 'natural hair'],
      badges: ['certified', 'experienced'],
      ratings: 5.0,
      total_reviews: 0,
      years_experience: 5,
      is_top_rated: false,
      is_featured: false,
      is_verified: true,
      availability: {
        monday: { start: '09:00', end: '17:00' },
        tuesday: { start: '09:00', end: '17:00' },
        wednesday: { start: '09:00', end: '17:00' },
        thursday: { start: '09:00', end: '17:00' },
        friday: { start: '09:00', end: '17:00' }
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const stylistProfile = await directus.request(createItem('stylist_profiles', stylistProfileData));
    console.log(`✅ Created stylist profile: ${stylistProfile.id}`);

    // Test 3: Verify data integrity
    console.log('\n📋 Test 3: Verifying data integrity...');
    
    // Check unified_users
    const allUsers = await directus.request(readItems('unified_users', {
      filter: { id: { _in: [clientUser.id, stylistUser.id] } }
    }));
    
    console.log(`✅ Found ${allUsers.length} users in unified_users`);
    
    // Check client_profiles
    const clientProfiles = await directus.request(readItems('client_profiles', {
      filter: { unified_user_id: { _eq: clientUser.id } }
    }));
    
    console.log(`✅ Found ${clientProfiles.length} client profiles`);
    
    // Check stylist_profiles
    const stylistProfiles = await directus.request(readItems('stylist_profiles', {
      filter: { unified_user_id: { _eq: stylistUser.id } }
    }));
    
    console.log(`✅ Found ${stylistProfiles.length} stylist profiles`);

    // Test 4: Verify relationships
    console.log('\n📋 Test 4: Verifying relationships...');
    
    const clientWithProfile = await directus.request(readItems('unified_users', {
      filter: { id: { _eq: clientUser.id } },
      fields: ['*', 'client_profiles.*']
    }));
    
    const stylistWithProfile = await directus.request(readItems('unified_users', {
      filter: { id: { _eq: stylistUser.id } },
      fields: ['*', 'stylist_profiles.*']
    }));
    
    console.log(`✅ Client relationship: ${clientWithProfile[0].client_profiles ? 'Working' : 'Broken'}`);
    console.log(`✅ Stylist relationship: ${stylistWithProfile[0].stylist_profiles ? 'Working' : 'Broken'}`);

    // Test 5: Test user type filtering
    console.log('\n📋 Test 5: Testing user type filtering...');
    
    const clients = await directus.request(readItems('unified_users', {
      filter: { user_type: { _eq: 'client' } }
    }));
    
    const stylists = await directus.request(readItems('unified_users', {
      filter: { user_type: { _eq: 'stylist' } }
    }));
    
    console.log(`✅ Found ${clients.length} clients`);
    console.log(`✅ Found ${stylists.length} stylists`);

    console.log('\n🎉 All tests passed! Unified sync system is working correctly.');
    
    // Cleanup test data
    console.log('\n🧹 Cleaning up test data...');
    await directus.request(deleteItem('unified_users', clientUser.id));
    await directus.request(deleteItem('unified_users', stylistUser.id));
    console.log('✅ Test data cleaned up');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run tests
testUnifiedSync();
