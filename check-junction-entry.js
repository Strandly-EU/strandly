#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function checkJunctionEntry() {
  try {
    console.log('🔍 Checking junction table entry...');
    
    // Get the most recent junction entry
    const junctionResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?sort=-date_created&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!junctionResponse.ok) {
      console.error('❌ Failed to fetch junction entry:', junctionResponse.status);
      return;
    }
    
    const junctionData = await junctionResponse.json();
    console.log('📋 Most recent junction entry:', JSON.stringify(junctionData, null, 2));
    
    if (junctionData.data.length > 0) {
      const entry = junctionData.data[0];
      console.log('🔍 Entry details:');
      console.log(`  - ID: ${entry.id}`);
      console.log(`  - stylist_profiles_id: ${entry.stylist_profiles_id} (type: ${typeof entry.stylist_profiles_id})`);
      console.log(`  - services_id: ${entry.services_id} (type: ${typeof entry.services_id})`);
      console.log(`  - date_created: ${entry.date_created}`);
      
      // Check if the stylist exists
      if (entry.stylist_profiles_id) {
        const stylistResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles/${entry.stylist_profiles_id}`, {
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`\n📡 Stylist ${entry.stylist_profiles_id} exists:`, stylistResponse.ok);
        if (stylistResponse.ok) {
          const stylist = await stylistResponse.json();
          console.log(`  - Name: ${stylist.data.first_name} ${stylist.data.last_name}`);
        }
      }
      
      // Check if the service exists
      if (entry.services_id) {
        const serviceResponse = await fetch(`${DIRECTUS_URL}/items/services/${entry.services_id}`, {
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`\n📡 Service ${entry.services_id} exists:`, serviceResponse.ok);
        if (serviceResponse.ok) {
          const service = await serviceResponse.json();
          console.log(`  - Name: ${service.data.name}`);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Check failed:', error);
  }
}

checkJunctionEntry();


