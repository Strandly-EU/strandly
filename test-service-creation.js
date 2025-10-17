#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function testServiceCreation() {
  try {
    console.log('🔍 Testing service creation...');
    
    // First, get the most recent stylist profile
    const stylistsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?sort=-date_created&limit=1`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!stylistsResponse.ok) {
      console.error('❌ Failed to fetch stylists:', stylistsResponse.status);
      return;
    }
    
    const stylists = await stylistsResponse.json();
    const currentStylist = stylists.data[0];
    console.log('🎯 Current stylist ID:', currentStylist.id);
    
    // Test 1: Create a service
    console.log('\n📡 Test 1: Creating a service...');
    const serviceData = {
      name: 'Test Hair Styling',
      description: 'Professional hair styling service for testing',
      price: 75,
      duration: 90,
      is_active: true,
      requires_confirmation: false,
      service_category: 'Styling',
      tags: ['Professional', 'Styling'],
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
    
    console.log('services POST status:', createServiceResponse.status);
    if (createServiceResponse.ok) {
      const createdService = await createServiceResponse.json();
      console.log('✅ Service created successfully:', createdService.data.id);
      
      // Test 2: Link service to stylist
      console.log('\n📡 Test 2: Linking service to stylist...');
      const junctionData = {
        stylist_profiles_id: currentStylist.id,
        services_id: createdService.data.id
      };
      
      const linkResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(junctionData)
      });
      
      console.log('stylist_profiles_services POST status:', linkResponse.status);
      if (linkResponse.ok) {
        const linkedJunction = await linkResponse.json();
        console.log('✅ Service linked to stylist successfully:', linkedJunction.data.id);
        
        // Test 3: Verify the service appears in stylist's services
        console.log('\n📡 Test 3: Verifying service appears in stylist services...');
        const servicesResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[stylist_profiles_id][_eq]=${currentStylist.id}&fields=services_id.*`, {
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (servicesResponse.ok) {
          const services = await servicesResponse.json();
          console.log('✅ Stylist services count:', services.data.length);
          if (services.data.length > 0) {
            console.log('📋 Services found:');
            services.data.forEach((junction, index) => {
              if (junction.services_id) {
                console.log(`  ${index + 1}. ${junction.services_id.name}: ${junction.services_id.description} (€${junction.services_id.price})`);
              }
            });
          }
        }
        
        // Clean up test data
        console.log('\n🧹 Cleaning up test data...');
        await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services/${linkedJunction.data.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        await fetch(`${DIRECTUS_URL}/items/services/${createdService.data.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log('✅ Test data cleaned up');
        console.log('🎉 Service creation and linking is working correctly!');
      } else {
        const errorText = await linkResponse.text();
        console.error('❌ Service linking failed:', errorText);
      }
    } else {
      const errorText = await createServiceResponse.text();
      console.error('❌ Service creation failed:', errorText);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testServiceCreation();


