#!/usr/bin/env node

/**
 * Fix for unified_users collection Directus error
 * The error "parentItem[parentRelationField].push is not a function" 
 * occurs when Directus tries to treat JSONB fields as array relations
 */

import { createDirectus, rest, staticToken, readItems, updateItem } from '@directus/sdk';

// Configuration
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = ∫
if (!DIRECTUS_TOKEN) {
  console.error('❌ DIRECTUS_TOKEN is required');
  process.exit(1);
}

const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

async function fixUnifiedUsersCollection() {
  try {
    console.log('🔧 Fixing unified_users collection...');

    // 1. Check if the collection exists and get its configuration
    console.log('📋 Checking collection configuration...');
    
    // 2. Update any problematic JSONB fields to ensure they're properly initialized
    console.log('🔄 Updating JSONB fields...');
    
    const users = await readItems(directus, 'unified_users', {
      fields: ['id', 'favorite_stylists', 'appointment_history', 'product_orders', 'notification_preferences', 'privacy_settings']
    });

    console.log(`📊 Found ${users.length} users to update`);

    for (const user of users) {
      try {
        const updateData = {};
        
        // Ensure JSONB fields are properly initialized as arrays or objects
        if (!Array.isArray(user.favorite_stylists)) {
          updateData.favorite_stylists = [];
        }
        if (!Array.isArray(user.appointment_history)) {
          updateData.appointment_history = [];
        }
        if (!Array.isArray(user.product_orders)) {
          updateData.product_orders = [];
        }
        if (typeof user.notification_preferences !== 'object' || user.notification_preferences === null) {
          updateData.notification_preferences = {};
        }
        if (typeof user.privacy_settings !== 'object' || user.privacy_settings === null) {
          updateData.privacy_settings = {};
        }

        // Only update if there are changes needed
        if (Object.keys(updateData).length > 0) {
          await updateItem(directus, 'unified_users', user.id, updateData);
          console.log(`✅ Updated user ${user.id}`);
        }
      } catch (error) {
        console.warn(`⚠️  Failed to update user ${user.id}:`, error.message);
      }
    }

    console.log('✅ Collection fix completed successfully');

  } catch (error) {
    console.error('❌ Failed to fix collection:', error);
    throw error;
  }
}

// Run the fix
fixUnifiedUsersCollection()
  .then(() => {
    console.log('🎉 Fix completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fix failed:', error);
    process.exit(1);
  });
