#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function fixBrokenJunctionEntries() {
  try {
    console.log('🔍 Fixing broken junction table entries...');
    
    // Get all junction entries with null values
    const brokenJunctionsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[_or][0][stylist_profiles_id][_null]=true&filter[_or][1][services_id][_null]=true`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!brokenJunctionsResponse.ok) {
      console.error('❌ Failed to fetch broken junctions:', brokenJunctionsResponse.status);
      return;
    }
    
    const brokenJunctions = await brokenJunctionsResponse.json();
    console.log('🔍 Found broken junction entries:', brokenJunctions.data.length);
    
    if (brokenJunctions.data.length > 0) {
      console.log('📋 Broken entries:');
      brokenJunctions.data.forEach((entry, index) => {
        console.log(`  ${index + 1}. ID: ${entry.id}, stylist_profiles_id: ${entry.stylist_profiles_id}, services_id: ${entry.services_id}`);
      });
      
      // Delete all broken entries
      console.log('\n🗑️ Deleting broken junction entries...');
      for (const entry of brokenJunctions.data) {
        const deleteResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services/${entry.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (deleteResponse.ok) {
          console.log(`✅ Deleted broken entry ${entry.id}`);
        } else {
          console.error(`❌ Failed to delete entry ${entry.id}:`, deleteResponse.status);
        }
      }
      
      console.log('✅ All broken junction entries cleaned up');
    } else {
      console.log('✅ No broken junction entries found');
    }
    
  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}

fixBrokenJunctionEntries();


