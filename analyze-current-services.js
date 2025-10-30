#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

async function analyzeCurrentServices() {
  try {
    console.log('🔍 Analyzing current service management approach...');
    
    // Get all services in the system
    const servicesResponse = await fetch(`${DIRECTUS_URL}/items/services?limit=20&sort=-date_created`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!servicesResponse.ok) {
      console.error('❌ Failed to fetch services:', servicesResponse.status);
      return;
    }
    
    const services = await servicesResponse.json();
    console.log('\n📋 Current Services in Database:');
    console.log('Total services:', services.data.length);
    
    services.data.forEach((service, index) => {
      console.log(`\n${index + 1}. ${service.name || 'Unnamed Service'}`);
      console.log(`   ID: ${service.id}`);
      console.log(`   Description: ${service.description || 'No description'}`);
      console.log(`   Price: €${service.price || '0'}`);
      console.log(`   Duration: ${service.duration_minutes || 'N/A'} minutes`);
      console.log(`   Active: ${service.is_active ? 'Yes' : 'No'}`);
      console.log(`   Created: ${service.date_created}`);
      console.log(`   Category: ${service.service_category || 'Uncategorized'}`);
    });
    
    // Get junction table entries
    const junctionsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?limit=10`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (junctionsResponse.ok) {
      const junctions = await junctionsResponse.json();
      console.log('\n🔗 Service-Stylist Links:');
      console.log('Total links:', junctions.data.length);
      
      junctions.data.forEach((junction, index) => {
        console.log(`\n${index + 1}. Junction ID: ${junction.id}`);
        console.log(`   Stylist ID: ${junction.stylist_profiles_id || 'NULL'}`);
        console.log(`   Service ID: ${junction.services_id || 'NULL'}`);
      });
    }
    
    // Analyze service patterns
    console.log('\n📊 Service Analysis:');
    const serviceCategories = {};
    const priceRanges = { '0-50': 0, '51-100': 0, '101-200': 0, '200+': 0 };
    
    services.data.forEach(service => {
      const category = service.service_category || 'Uncategorized';
      serviceCategories[category] = (serviceCategories[category] || 0) + 1;
      
      const price = parseFloat(service.price) || 0;
      if (price <= 50) priceRanges['0-50']++;
      else if (price <= 100) priceRanges['51-100']++;
      else if (price <= 200) priceRanges['101-200']++;
      else priceRanges['200+']++;
    });
    
    console.log('\nCategories:');
    Object.entries(serviceCategories).forEach(([category, count]) => {
      console.log(`  ${category}: ${count} services`);
    });
    
    console.log('\nPrice Ranges:');
    Object.entries(priceRanges).forEach(([range, count]) => {
      console.log(`  €${range}: ${count} services`);
    });
    
  } catch (error) {
    console.error('❌ Analysis failed:', error);
  }
}

analyzeCurrentServices();


