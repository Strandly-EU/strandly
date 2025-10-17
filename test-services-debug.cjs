#!/usr/bin/env node

/**
 * Debug Services Display
 * Test the service transformation and display logic
 */

const { createDirectus, rest, readItems, staticToken } = require('@directus/sdk');

const directus = createDirectus('https://strandly.onrender.com')
  .with(rest())
  .with(staticToken('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'));

async function debugServices() {
  try {
    console.log('🔍 Debugging services for search page...');
    
    // Get stylists with services (same query as searchStylists)
    const response = await directus.request(readItems('stylist_profiles', {
      filter: {},
      limit: 3,
      fields: ['*', 'services.services_id.*']
    }));

    console.log(`📊 Found ${response.length} stylists`);
    
    response.forEach((stylist, index) => {
      console.log(`\n--- Stylist ${index + 1} ---`);
      console.log(`ID: ${stylist.id}`);
      console.log(`Name: ${stylist.business_name || stylist.first_name + ' ' + stylist.last_name}`);
      console.log(`Headline: ${stylist.headline || 'No headline'}`);
      console.log(`Bio: ${stylist.bio || 'No bio'}`);
      
      // Test the transformation logic
      const services = stylist.services?.map((s) => s.services_id).filter((s) => s !== null && s !== undefined) || [];
      console.log(`Services count: ${services.length}`);
      
      if (services.length > 0) {
        console.log('Services (transformed):');
        services.forEach((service, serviceIndex) => {
          const serviceName = typeof service === 'string' ? service : (service?.name || 'Service');
          console.log(`  ${serviceIndex + 1}. ${serviceName} - €${service.price}`);
        });
      } else {
        console.log('No services found');
      }
    });

  } catch (error) {
    console.error('❌ Error debugging services:', error);
  }
}

debugServices();
