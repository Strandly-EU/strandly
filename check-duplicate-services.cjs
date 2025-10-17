#!/usr/bin/env node

/**
 * Check for Duplicate Service Links
 * Identifies and optionally removes duplicate service links for stylists
 */

const { createDirectus, rest, readItems, deleteItem, staticToken } = require('@directus/sdk');

const directus = createDirectus('https://strandly.onrender.com')
  .with(rest())
  .with(staticToken('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'));

async function checkDuplicateServices() {
  try {
    console.log('🔍 Checking for duplicate service links for stylist ID 521...');
    
    // Get all service links for this stylist
    const serviceLinks = await directus.request(readItems('stylist_profiles_services', {
      filter: {
        stylist_profiles_id: {
          _eq: 521
        }
      },
      fields: ['*', 'services_id.*']
    }));

    console.log(`📊 Total service links found: ${serviceLinks.length}`);
    
    // Group by service ID to find duplicates
    const serviceGroups = {};
    serviceLinks.forEach(link => {
      const serviceId = link.services_id;
      if (!serviceGroups[serviceId]) {
        serviceGroups[serviceId] = [];
      }
      serviceGroups[serviceId].push(link);
    });

    // Find duplicates
    const duplicates = Object.entries(serviceGroups).filter(([serviceId, links]) => links.length > 1);
    
    if (duplicates.length > 0) {
      console.log(`\n❌ Found ${duplicates.length} services with duplicate links:`);
      
      duplicates.forEach(([serviceId, links]) => {
        const service = links[0].services_id;
        console.log(`\n  Service: ${service.name} (ID: ${serviceId})`);
        console.log(`  Duplicate links: ${links.length}`);
        links.forEach((link, index) => {
          console.log(`    ${index + 1}. Junction ID: ${link.id}, Created: ${link.date_created}`);
        });
      });

      console.log('\n🧹 Cleaning up duplicates (keeping the most recent)...');
      
      // Remove duplicates, keeping the most recent one
      for (const [serviceId, links] of duplicates) {
        // Sort by date_created descending (most recent first)
        const sortedLinks = links.sort((a, b) => new Date(b.date_created) - new Date(a.date_created));
        
        // Keep the first (most recent) and delete the rest
        const toDelete = sortedLinks.slice(1);
        
        for (const link of toDelete) {
          try {
            await directus.request(deleteItem('stylist_profiles_services', link.id));
            console.log(`  ✅ Deleted duplicate link ID: ${link.id}`);
          } catch (error) {
            console.log(`  ❌ Failed to delete link ID: ${link.id} - ${error.message}`);
          }
        }
      }
      
      console.log('\n✅ Duplicate cleanup completed!');
    } else {
      console.log('\n✅ No duplicate service links found!');
    }

    // Show final service count
    const finalLinks = await directus.request(readItems('stylist_profiles_services', {
      filter: {
        stylist_profiles_id: {
          _eq: 521
        }
      },
      fields: ['*', 'services_id.*']
    }));

    console.log(`\n📊 Final service count: ${finalLinks.length}`);
    finalLinks.forEach((link, index) => {
      const service = link.services_id;
      console.log(`  ${index + 1}. ${service.name} - €${service.price}`);
    });

  } catch (error) {
    console.error('❌ Error checking duplicate services:', error);
  }
}

checkDuplicateServices();
