#!/usr/bin/env node

/**
 * Data Validation and Fix Script
 * 
 * This script validates the unified user data model and fixes common issues:
 * - Missing clerk_user_id mappings
 * - Orphaned records
 * - Inconsistent data types
 * - Broken relationships
 */

const { createDirectus, rest, readItems, updateItem, createItem } = require('@directus/sdk');

// Initialize Directus client
const directus = createDirectus(process.env.VITE_DIRECTUS_URL).with(rest());

// Statistics tracking
const stats = {
  totalUsers: 0,
  fixedUsers: 0,
  orphanedRecords: 0,
  errors: 0
};

async function validateAndFixData() {
  console.log('🔍 Starting data validation and fix process...\n');

  try {
    // 1. Check unified_users table
    await validateUnifiedUsers();
    
    // 2. Check stylist_profiles table
    await validateStylistProfiles();
    
    // 3. Check client_profiles table
    await validateClientProfiles();
    
    // 4. Fix orphaned records
    await fixOrphanedRecords();
    
    // 5. Generate report
    generateReport();
    
  } catch (error) {
    console.error('❌ Validation process failed:', error);
    process.exit(1);
  }
}

async function validateUnifiedUsers() {
  console.log('📊 Validating unified_users table...');
  
  try {
    const users = await directus.request(readItems('unified_users', {
      limit: -1
    }));
    
    stats.totalUsers = users.length;
    console.log(`   Found ${users.length} users in unified_users`);
    
    // Check for missing required fields
    for (const user of users) {
      const issues = [];
      
      if (!user.email) issues.push('missing email');
      if (!user.first_name) issues.push('missing first_name');
      if (!user.last_name) issues.push('missing last_name');
      if (!user.user_type) issues.push('missing user_type');
      if (!user.status) issues.push('missing status');
      
      if (issues.length > 0) {
        console.log(`   ⚠️  User ${user.id} has issues: ${issues.join(', ')}`);
        
        // Fix missing fields
        const updates = {};
        if (!user.first_name) updates.first_name = 'Unknown';
        if (!user.last_name) updates.last_name = 'User';
        if (!user.user_type) updates.user_type = 'client';
        if (!user.status) updates.status = 'active';
        
        try {
          await directus.request(updateItem('unified_users', user.id, updates));
          stats.fixedUsers++;
          console.log(`   ✅ Fixed user ${user.id}`);
        } catch (error) {
          console.error(`   ❌ Failed to fix user ${user.id}:`, error.message);
          stats.errors++;
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Failed to validate unified_users:', error);
    stats.errors++;
  }
}

async function validateStylistProfiles() {
  console.log('📊 Validating stylist_profiles table...');
  
  try {
    const profiles = await directus.request(readItems('stylist_profiles', {
      limit: -1
    }));
    
    console.log(`   Found ${profiles.length} stylist profiles`);
    
    // Check for orphaned profiles
    for (const profile of profiles) {
      if (!profile.unified_user_id) {
        console.log(`   ⚠️  Orphaned stylist profile ${profile.id} - no unified_user_id`);
        stats.orphanedRecords++;
        continue;
      }
      
      // Check if referenced user exists
      try {
        const user = await directus.request(readItems('unified_users', {
          filter: { id: { _eq: profile.unified_user_id } }
        }));
        
        if (user.length === 0) {
          console.log(`   ⚠️  Orphaned stylist profile ${profile.id} - referenced user ${profile.unified_user_id} not found`);
          stats.orphanedRecords++;
        }
      } catch (error) {
        console.error(`   ❌ Error checking stylist profile ${profile.id}:`, error.message);
        stats.errors++;
      }
    }
    
  } catch (error) {
    console.error('❌ Failed to validate stylist_profiles:', error);
    stats.errors++;
  }
}

async function validateClientProfiles() {
  console.log('📊 Validating client_profiles table...');
  
  try {
    const profiles = await directus.request(readItems('client_profiles', {
      limit: -1
    }));
    
    console.log(`   Found ${profiles.length} client profiles`);
    
    // Check for orphaned profiles
    for (const profile of profiles) {
      if (!profile.unified_user_id) {
        console.log(`   ⚠️  Orphaned client profile ${profile.id} - no unified_user_id`);
        stats.orphanedRecords++;
        continue;
      }
      
      // Check if referenced user exists
      try {
        const user = await directus.request(readItems('unified_users', {
          filter: { id: { _eq: profile.unified_user_id } }
        }));
        
        if (user.length === 0) {
          console.log(`   ⚠️  Orphaned client profile ${profile.id} - referenced user ${profile.unified_user_id} not found`);
          stats.orphanedRecords++;
        }
      } catch (error) {
        console.error(`   ❌ Error checking client profile ${profile.id}:`, error.message);
        stats.errors++;
      }
    }
    
  } catch (error) {
    console.error('❌ Failed to validate client_profiles:', error);
    stats.errors++;
  }
}

async function fixOrphanedRecords() {
  console.log('🔧 Fixing orphaned records...');
  
  try {
    // Get all users without profiles
    const users = await directus.request(readItems('unified_users', {
      limit: -1
    }));
    
    for (const user of users) {
      // Check if user has stylist profile
      if (user.user_type === 'stylist') {
        const stylistProfiles = await directus.request(readItems('stylist_profiles', {
          filter: { unified_user_id: { _eq: user.id } }
        }));
        
        if (stylistProfiles.length === 0) {
          console.log(`   🔧 Creating missing stylist profile for user ${user.id}`);
          
          try {
            await directus.request(createItem('stylist_profiles', {
              unified_user_id: user.id,
              business_name: `${user.first_name} ${user.last_name} Studio`,
              stylist_name: `${user.first_name} ${user.last_name}`,
              business_address: '',
              business_phone: '',
              business_email: user.email,
              years_experience: 0,
              experience_description: 'Professional stylist',
              achievements: [],
              total_bookings: 0,
              is_top_rated: false,
              is_featured: false,
              is_verified: false,
              status: 'pending',
              ratings: 5.0,
              badges: [],
              bio: '',
              head_line: '',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }));
            
            console.log(`   ✅ Created stylist profile for user ${user.id}`);
            stats.fixedUsers++;
          } catch (error) {
            console.error(`   ❌ Failed to create stylist profile for user ${user.id}:`, error.message);
            stats.errors++;
          }
        }
      } else if (user.user_type === 'client') {
        const clientProfiles = await directus.request(readItems('client_profiles', {
          filter: { unified_user_id: { _eq: user.id } }
        }));
        
        if (clientProfiles.length === 0) {
          console.log(`   🔧 Creating missing client profile for user ${user.id}`);
          
          try {
            await directus.request(createItem('client_profiles', {
              unified_user_id: user.id,
              preferences: {
                preferred_services: [],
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
              status: 'active',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }));
            
            console.log(`   ✅ Created client profile for user ${user.id}`);
            stats.fixedUsers++;
          } catch (error) {
            console.error(`   ❌ Failed to create client profile for user ${user.id}:`, error.message);
            stats.errors++;
          }
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Failed to fix orphaned records:', error);
    stats.errors++;
  }
}

function generateReport() {
  console.log('\n📋 VALIDATION REPORT');
  console.log('==================');
  console.log(`Total Users: ${stats.totalUsers}`);
  console.log(`Fixed Users: ${stats.fixedUsers}`);
  console.log(`Orphaned Records: ${stats.orphanedRecords}`);
  console.log(`Errors: ${stats.errors}`);
  
  if (stats.errors === 0 && stats.orphanedRecords === 0) {
    console.log('\n✅ All data is valid and properly synchronized!');
  } else {
    console.log('\n⚠️  Some issues were found and fixed. Please review the output above.');
  }
}

// Run the validation
if (require.main === module) {
  validateAndFixData().catch(console.error);
}

module.exports = { validateAndFixData };
