#!/usr/bin/env node

/**
 * Test Service Display
 * Verifies that services are properly linked and can be fetched
 */

const { createDirectus, rest, readItems, staticToken } = require('@directus/sdk');

const directus = createDirectus('https://strandly.onrender.com')
  .with(rest())
  .with(staticToken('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'));

async function testServiceDisplay() {
  try {
    console.log('🔍 Testing service display for stylist ID 521...');
    
    // Check if there are any services linked to this stylist
    const junctionEntries = await directus.request(readItems('stylist_profiles_services', {
      filter: {
        stylist_profiles_id: {
          _eq: 521
        }
      },
      fields: ['*', 'services_id.*']
    }));

    console.log('📊 Junction table entries:', junctionEntries.length);
    
    if (junctionEntries.length > 0) {
      console.log('✅ Services found in junction table:');
      junctionEntries.forEach((entry, index) => {
        console.log(`  ${index + 1}. Service ID: ${entry.services_id}, Junction ID: ${entry.id}`);
        if (entry.services_id) {
          console.log(`     Service Name: ${entry.services_id.name || 'N/A'}`);
          console.log(`     Service Price: ${entry.services_id.price || 'N/A'}`);
        }
      });
    } else {
      console.log('❌ No services found in junction table');
    }

    // Also check the stylist profile directly
    const stylistProfile = await directus.request(readItems('stylist_profiles', {
      filter: {
        id: {
          _eq: 521
        }
      },
      fields: ['id', 'first_name', 'last_name', 'business_name', 'services.*']
    }));

    console.log('\n📋 Stylist profile services:');
    if (stylistProfile.length > 0) {
      const stylist = stylistProfile[0];
      console.log(`Stylist: ${stylist.first_name} ${stylist.last_name} (${stylist.business_name})`);
      console.log(`Services count: ${stylist.services?.length || 0}`);
      
      if (stylist.services && stylist.services.length > 0) {
        stylist.services.forEach((service, index) => {
          console.log(`  ${index + 1}. ${service.name} - €${service.price}`);
        });
      }
    }

  } catch (error) {
    console.error('❌ Error testing service display:', error);
  }
}

testServiceDisplay();
