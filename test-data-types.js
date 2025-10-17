#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testDataTypes() {
  try {
    console.log('🔍 Testing data types for service creation...');
    
    // Get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    const stylists = await stylistsResponse.json();
    const currentStylist = stylists.data[0];
    const stylistId = currentStylist.id;
    console.log('🎯 Current stylist ID:', stylistId, 'Type:', typeof stylistId);
    
    // Create a service
    const serviceData = {
      name: 'Data Type Test Service',
      description: 'Testing data type handling',
      price: 50,
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: 60,
      is_active: true,
      buffer_time_after: 10,
      requires_confirmation: false,
      display_order: 1
    };
    
    console.log('\n📡 Creating service...');
    const createServiceResponse = await fetch(`${DIRECTUS_URL}/items/services`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(serviceData)
    });
    
    if (!createServiceResponse.ok) {
      console.error('❌ Service creation failed:', createServiceResponse.status);
      return;
    }
    
    const createdService = await createServiceResponse.json();
    const serviceId = createdService.data.id;
    console.log('✅ Service created with ID:', serviceId, 'Type:', typeof serviceId);
    
    // Test different data type approaches for the junction table
    console.log('\n📡 Testing junction table with different data types...');
    
    // Test 1: Both as integers
    console.log('Test 1: Both as integers');
    const junctionData1 = {
      stylist_profiles_id: parseInt(stylistId),
      services_id: parseInt(serviceId)
    };
    console.log('Junction data 1:', junctionData1);
    
    const linkResponse1 = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(junctionData1)
    });
    
    console.log('Link response 1 status:', linkResponse1.status);
    if (linkResponse1.ok) {
      const linkedJunction1 = await linkResponse1.json();
      console.log('✅ Junction created with ID:', linkedJunction1.data.id);
      
      // Verify the junction entry
      const verifyResponse1 = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services/${linkedJunction1.data.id}`, {
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (verifyResponse1.ok) {
        const verifyData1 = await verifyResponse1.json();
        console.log('Verified junction data:', verifyData1.data);
      }
      
      // Clean up
      await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services/${linkedJunction1.data.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
    } else {
      const errorText1 = await linkResponse1.text();
      console.error('❌ Link failed:', errorText1);
    }
    
    // Clean up service
    await fetch(`${DIRECTUS_URL}/items/services/${serviceId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Test completed and cleaned up');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testDataTypes();


