#!/usr/bin/env node

/**
 * Clean All Duplicate Service Links
 * Removes all duplicate service links, keeping only one of each service
 */

const { createDirectus, rest, readItems, deleteItem, staticToken } = require('@directus/sdk');

const directus = createDirectus('https://strandly.onrender.com')
  .with(rest())
  .with(staticToken('hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN'));

async function cleanAllDuplicates() {
  try {
    console.log('🧹 Cleaning all duplicate service links for stylist ID 521...');
    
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
      const serviceId = link.services_id?.id || link.services_id;
      if (!serviceGroups[serviceId]) {
        serviceGroups[serviceId] = [];
      }
      serviceGroups[serviceId].push(link);
    });

    console.log(`📊 Unique services: ${Object.keys(serviceGroups).length}`);
    
    // Remove all duplicates, keeping only the first one of each service
    let totalDeleted = 0;
    
    for (const [serviceId, links] of Object.entries(serviceGroups)) {
      if (links.length > 1) {
        const service = links[0].services_id;
        console.log(`\n🔧 Service: ${service.name} (ID: ${serviceId}) - ${links.length} duplicates`);
        
        // Keep the first one, delete the rest
        const toDelete = links.slice(1);
        
        for (const link of toDelete) {
          try {
            await directus.request(deleteItem('stylist_profiles_services', link.id));
            console.log(`  ✅ Deleted duplicate link ID: ${link.id}`);
            totalDeleted++;
          } catch (error) {
            console.log(`  ❌ Failed to delete link ID: ${link.id} - ${error.message}`);
          }
        }
      }
    }

    console.log(`\n✅ Cleanup completed! Deleted ${totalDeleted} duplicate links.`);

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
    console.error('❌ Error cleaning duplicates:', error);
  }
}

cleanAllDuplicates();
