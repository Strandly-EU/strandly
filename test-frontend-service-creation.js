#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

// Simulate the frontend service creation flow
async function testFrontendServiceCreation() {
  try {
    console.log('🔍 Testing frontend service creation flow...');
    
    // Get the most recent stylist profile (simulating the frontend getting stylistId)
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
    
    // Simulate the service data that would come from the frontend form
    const serviceData = {
      name: 'Frontend Test Service',
      description: 'Service created via frontend simulation',
      price: 65,
      currency: 'EUR',
      price_is_from: false,
      duration_minutes: 90,
      is_active: true,
      buffer_time_after: 15,
      requires_confirmation: false,
      display_order: 1
    };
    
    console.log('📝 Service data to create:', serviceData);
    
    // Step 1: Create service (simulating robustDirectusApi.createService)
    console.log('\n📡 Step 1: Creating service via robust API...');
    const createServiceResponse = await fetch(`${DIRECTUS_URL}/items/services`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(serviceData)
    });
    
    if (!createServiceResponse.ok) {
      const errorText = await createServiceResponse.text();
      console.error('❌ Service creation failed:', createServiceResponse.status, errorText);
      return;
    }
    
    const createdService = await createServiceResponse.json();
    const serviceId = createdService.data.id;
    console.log('✅ Service created with ID:', serviceId);
    
    // Step 2: Link service to stylist (simulating robustDirectusApi.linkServiceToStylist)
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
      const errorText = await linkResponse.text();
      console.error('❌ Service linking failed:', linkResponse.status, errorText);
      return;
    }
    
    const linkedJunction = await linkResponse.json();
    console.log('✅ Service linked with junction ID:', linkedJunction.data.id);
    
    // Step 3: Query for stylist's services (simulating the frontend query)
    console.log('\n📡 Step 3: Querying stylist services...');
    const servicesQuery = `${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${stylistId}&fields=services_id.*`;
    
    const servicesResponse = await fetch(servicesQuery, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!servicesResponse.ok) {
      const errorText = await servicesResponse.text();
      console.error('❌ Services query failed:', servicesResponse.status, errorText);
      return;
    }
    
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
      console.log('🎉 Frontend service creation flow is working correctly!');
    } else {
      console.log('❌ No services found - there might be an issue with the query or data');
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

testFrontendServiceCreation();


