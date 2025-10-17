#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testSimpleStylistQuery() {
  try {
    console.log('🔍 Testing simple stylist query...');
    
    // Try a basic query first
    const basicResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Basic query status:', basicResponse.status);
    if (basicResponse.ok) {
      const basicData = await basicResponse.json();
      console.log('Basic query result:', JSON.stringify(basicData.data[0], null, 2));
    } else {
      const errorText = await basicResponse.text();
      console.error('Basic query failed:', errorText);
    }
    
    // Try with specific fields
    const fieldsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?fields=id,clerk_user_id,first_name,last_name&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('\nFields query status:', fieldsResponse.status);
    if (fieldsResponse.ok) {
      const fieldsData = await fieldsResponse.json();
      console.log('Fields query result:', JSON.stringify(fieldsData.data[0], null, 2));
    } else {
      const errorText = await fieldsResponse.text();
      console.error('Fields query failed:', errorText);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testSimpleStylistQuery();


