#!/usr/bin/env node

/**
 * Test Search Services
 * Verifies that services are being fetched correctly in search results
 */

const { createDirectus, rest, readItems, staticToken } = require('@directus/sdk');

const directus = createDirectus('https://strandly.onrender.com')
  .with(rest())
  .with(staticToken('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'));

async function testSearchServices() {
  try {
    console.log('🔍 Testing search services for stylist ID 521...');
    
    // Test the same query that searchStylists uses
    const response = await directus.request(readItems('stylist_profiles', {
      filter: {},
      limit: 5,
      fields: ['*', 'services.services_id.*']
    }));

    console.log(`📊 Found ${response.length} stylists`);
    
    response.forEach((stylist, index) => {
      console.log(`\n--- Stylist ${index + 1} ---`);
      console.log(`ID: ${stylist.id}`);
      console.log(`Name: ${stylist.business_name || stylist.first_name + ' ' + stylist.last_name}`);
      console.log(`Clerk ID: ${stylist.clerk_user_id}`);
      
      // Check services
      const services = stylist.services || [];
      console.log(`Services count: ${services.length}`);
      
      if (services.length > 0) {
        console.log('Services:');
        services.forEach((service, serviceIndex) => {
          if (service.services_id) {
            console.log(`  ${serviceIndex + 1}. ${service.services_id.name} - €${service.services_id.price}`);
          } else {
            console.log(`  ${serviceIndex + 1}. Invalid service data:`, service);
          }
        });
      } else {
        console.log('No services found');
      }
    });

  } catch (error) {
    console.error('❌ Error testing search services:', error);
  }
}

testSearchServices();
