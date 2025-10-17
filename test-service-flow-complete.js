#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testServiceFlowComplete() {
  try {
    console.log('🔍 Testing complete service flow...');
    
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
    console.log('🎯 Current stylist ID:', stylistId);
    
    // Step 1: Create a service
    console.log('\n📡 Step 1: Creating a service...');
    const serviceData = {
      name: 'Complete Test Hair Styling',
      description: 'Complete test service for debugging',
      price: 85,
      duration: 120,
      is_active: true,
      requires_confirmation: false,
      service_category: 'Styling',
      tags: ['Professional', 'Styling', 'Test'],
      is_popular: false,
      display_order: 1
    };
    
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
    console.log('✅ Service created with ID:', serviceId);
    
    // Step 2: Link service to stylist
    console.log('\n📡 Step 2: Linking service to stylist...');
    const junctionData = {
      stylist_profiles_id: stylistId,
      services_id: serviceId
    };
    
    const linkResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(junctionData)
    });
    
    if (!linkResponse.ok) {
      console.error('❌ Service linking failed:', linkResponse.status);
      return;
    }
    
    const linkedJunction = await linkResponse.json();
    console.log('✅ Service linked with junction ID:', linkedJunction.data.id);
    
    // Step 3: Wait a moment for database consistency
    console.log('\n⏳ Waiting for database consistency...');
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Step 4: Query for stylist's services using the exact same query as the frontend
    console.log('\n📡 Step 4: Querying stylist services...');
    const servicesQuery = `${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`;
    console.log('Query URL:', servicesQuery);
    
    const servicesResponse = await fetch(servicesQuery, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Services query status:', servicesResponse.status);
    if (servicesResponse.ok) {
      const services = await servicesResponse.json();
      console.log('✅ Services found:', services.data.length);
      
      if (services.data.length > 0) {
        console.log('📋 Services details:');
        services.data.forEach((junction, index) => {
          if (junction.services_id) {
            console.log(`  ${index + 1}. ${junction.services_id.name}: ${junction.services_id.description} (€${junction.services_id.price})`);
          } else {
            console.log(`  ${index + 1}. [NULL SERVICE]`);
          }
        });
      } else {
        console.log('❌ No services found - this is the problem!');
        
        // Debug: Check what's in the junction table
        console.log('\n🔍 Debug: Checking all junction entries...');
        const allJunctionsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?limit=5`, {
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (allJunctionsResponse.ok) {
          const allJunctions = await allJunctionsResponse.json();
          console.log('All junction entries:', JSON.stringify(allJunctions.data, null, 2));
        }
      }
    } else {
      const errorText = await servicesResponse.text();
      console.error('❌ Services query failed:', errorText);
    }
    
    // Clean up
    console.log('\n🧹 Cleaning up test data...');
    await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services/${linkedJunction.data.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    await fetch(`${DIRECTUS_URL}/items/services/${serviceId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Test data cleaned up');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testServiceFlowComplete();


