#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function checkPermissions() {
  try {
    console.log('🔍 Checking API permissions...');
    
    const collections = [
      'stylist_profiles',
      'services', 
      'stylist_profiles_services',
      'user_profiles',
      'client_profiles',
      'directus_files',
      'stylist_profiles_files'
    ];
    
    for (const collection of collections) {
      console.log(`\n📡 Testing ${collection}...`);
      
      // Test READ permission
      const readResponse = await fetch(`${DIRECTUS_URL}/items/${collection}?limit=1`, {
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log(`  READ: ${readResponse.status} ${readResponse.ok ? '✅' : '❌'}`);
      
      // Test CREATE permission (only for non-system collections)
      if (!collection.startsWith('directus_')) {
        const createResponse = await fetch(`${DIRECTUS_URL}/items/${collection}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({})
        });
        
        console.log(`  CREATE: ${createResponse.status} ${createResponse.ok ? '✅' : '❌'}`);
        
        if (!createResponse.ok) {
          const errorText = await createResponse.text();
          console.log(`    Error: ${errorText.substring(0, 200)}...`);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Permission check failed:', error);
  }
}

checkPermissions();


