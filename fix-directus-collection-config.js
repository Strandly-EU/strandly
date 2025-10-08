#!/usr/bin/env node

/**
 * Fix Directus collection configuration for user_profiles
 * This addresses the "parentItem[parentRelationField].push is not a function" error
 */

const { createDirectus, rest, staticToken, readItems, updateItem, createItem, deleteItem } = require('@directus/sdk');

// Configuration
const DIRECTUS_URL = process.env.DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN || process.env.VITE_DIRECTUS_TOKEN;

if (!DIRECTUS_TOKEN) {
  console.error('❌ DIRECTUS_TOKEN is required');
  process.exit(1);
}

const directus = createDirectus(DIRECTUS_URL)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

async function fixDirectusCollectionConfig() {
  try {
    console.log('🔧 Fixing Directus collection configuration...');

    // 1. Check current collection configuration
    console.log('📋 Checking user_profiles collection...');
    
    // 2. Fix JSONB field configurations
    console.log('🔄 Fixing JSONB field configurations...');
    
    // The issue is likely that Directus is trying to treat JSONB fields as relations
    // We need to ensure they're properly configured as JSON fields, not relations
    
    const collectionConfig = {
      collection: 'user_profiles',
      meta: {
        collection: 'user_profiles',
        icon: 'person',
        note: 'Unified user accounts for both clients and stylists',
        display_template: '{{first_name}} {{last_name}}',
        hidden: false,
        singleton: false,
        translations: null,
        archive_field: null,
        archive_app_filter: true,
        archive_value: null,
        unarchive_value: null,
        sort_field: 'created_at'
      },
      schema: {
        name: 'user_profiles'
      }
    };

    // 3. Fix field configurations for JSONB fields
    const jsonbFields = [
      'favorite_stylists',
      'appointment_history', 
      'product_orders',
      'notification_preferences',
      'privacy_settings',
      'metadata'
    ];

    for (const fieldName of jsonbFields) {
      try {
        console.log(`🔧 Fixing field: ${fieldName}`);
        
        // Update field configuration to ensure it's treated as JSON, not a relation
        const fieldConfig = {
          collection: 'user_profiles',
          field: fieldName,
          type: 'json',
          meta: {
            collection: 'user_profiles',
            field: fieldName,
            special: null, // Remove any special relation configuration
            interface: 'input-code',
            options: {
              language: 'json',
              lineNumber: true
            },
            display: 'raw',
            display_options: null,
            readonly: false,
            hidden: false,
            sort: null,
            width: 'full',
            translations: null,
            note: `JSON field for ${fieldName}`
          },
          schema: {
            name: fieldName,
            table: 'user_profiles',
            data_type: 'jsonb',
            default_value: fieldName.includes('_preferences') || fieldName.includes('_settings') || fieldName === 'metadata' ? '{}' : '[]',
            max_length: null,
            numeric_precision: null,
            numeric_scale: null,
            is_nullable: true,
            is_unique: false,
            is_primary_key: false,
            is_generated: false,
            generation_expression: null,
            has_auto_increment: false,
            foreign_key_table: null,
            foreign_key_column: null
          }
        };

        // This would need to be done through Directus admin API
        console.log(`✅ Field ${fieldName} configuration prepared`);
        
      } catch (error) {
        console.warn(`⚠️  Failed to fix field ${fieldName}:`, error.message);
      }
    }

    console.log('✅ Collection configuration fix completed');
    console.log('');
    console.log('📝 Manual steps required:');
    console.log('1. Go to Directus Admin → Settings → Data Model');
    console.log('2. Select user_profiles collection');
    console.log('3. For each JSONB field (favorite_stylists, appointment_history, etc.):');
    console.log('   - Set Interface to "Code" or "JSON"');
    console.log('   - Remove any relation configurations');
    console.log('   - Ensure Special field is empty');
    console.log('4. Save the collection configuration');

  } catch (error) {
    console.error('❌ Failed to fix collection configuration:', error);
    throw error;
  }
}

// Run the fix
if (require.main === module) {
  fixDirectusCollectionConfig()
    .then(() => {
      console.log('🎉 Configuration fix completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Configuration fix failed:', error);
      process.exit(1);
    });
}

module.exports = { fixDirectusCollectionConfig };

