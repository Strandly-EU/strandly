#!/usr/bin/env node

const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

// Service templates for Afro hair styling
const SERVICE_TEMPLATES = [
  {
    name: "Box Braids (Small)",
    description: "Small box braids for a neat, professional look. Perfect for protective styling.",
    basePrice: 100,
    duration: 300, // 5 hours
    category: "Braids",
    difficulty: "Intermediate",
    tags: ["protective", "long-lasting", "versatile"],
    isCustomizable: true
  },
  {
    name: "Box Braids (Medium)",
    description: "Medium-sized box braids offering a balance between style and manageability.",
    basePrice: 80,
    duration: 240, // 4 hours
    category: "Braids",
    difficulty: "Intermediate",
    tags: ["protective", "medium-term", "stylish"],
    isCustomizable: true
  },
  {
    name: "Box Braids (Large)",
    description: "Large box braids for a bold, statement look. Quicker to install.",
    basePrice: 60,
    duration: 180, // 3 hours
    category: "Braids",
    difficulty: "Beginner",
    tags: ["protective", "quick", "bold"],
    isCustomizable: true
  },
  {
    name: "Senegalese Twists",
    description: "Elegant Senegalese twists using synthetic or human hair extensions.",
    basePrice: 90,
    duration: 240, // 4 hours
    category: "Twists",
    difficulty: "Advanced",
    tags: ["elegant", "versatile", "long-lasting"],
    isCustomizable: true
  },
  {
    name: "Ghana Braids",
    description: "Traditional Ghana braids with intricate patterns and designs.",
    basePrice: 120,
    duration: 360, // 6 hours
    category: "Braids",
    difficulty: "Advanced",
    tags: ["traditional", "intricate", "artistic"],
    isCustomizable: true
  },
  {
    name: "Locs Installation",
    description: "Professional loc installation and maintenance for all hair types.",
    basePrice: 150,
    duration: 480, // 8 hours
    category: "Locs",
    difficulty: "Advanced",
    tags: ["permanent", "low-maintenance", "natural"],
    isCustomizable: true
  },
  {
    name: "Locs Maintenance",
    description: "Regular maintenance and retwisting of existing locs.",
    basePrice: 80,
    duration: 120, // 2 hours
    category: "Locs",
    difficulty: "Intermediate",
    tags: ["maintenance", "quick", "essential"],
    isCustomizable: true
  },
  {
    name: "Natural Hair Wash & Style",
    description: "Gentle wash and styling for natural hair with professional products.",
    basePrice: 50,
    duration: 90, // 1.5 hours
    category: "Natural Hair",
    difficulty: "Beginner",
    tags: ["gentle", "moisturizing", "regular"],
    isCustomizable: true
  },
  {
    name: "Protective Style Maintenance",
    description: "Maintenance and touch-ups for existing protective styles.",
    basePrice: 40,
    duration: 60, // 1 hour
    category: "Protective Styles",
    difficulty: "Beginner",
    tags: ["maintenance", "quick", "affordable"],
    isCustomizable: true
  },
  {
    name: "Cornrows",
    description: "Traditional cornrows in various patterns and designs.",
    basePrice: 60,
    duration: 120, // 2 hours
    category: "Braids",
    difficulty: "Intermediate",
    tags: ["traditional", "versatile", "quick"],
    isCustomizable: true
  },
  {
    name: "Faux Locs",
    description: "Beautiful faux locs that look natural and last for weeks.",
    basePrice: 110,
    duration: 300, // 5 hours
    category: "Locs",
    difficulty: "Advanced",
    tags: ["temporary", "natural-looking", "versatile"],
    isCustomizable: true
  },
  {
    name: "Twist Out",
    description: "Two-strand twist out for defined, bouncy curls.",
    basePrice: 70,
    duration: 150, // 2.5 hours
    category: "Natural Hair",
    difficulty: "Intermediate",
    tags: ["defined", "bouncy", "temporary"],
    isCustomizable: true
  }
];

async function implementServiceTemplates() {
  try {
    console.log('🚀 Implementing service template system...');
    
    // Step 1: Clean up existing bad data
    console.log('\n🧹 Step 1: Cleaning up existing service data...');
    
    // Get all current services
    const servicesResponse = await fetch(`${DIRECTUS_URL}/items/services?limit=100`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (servicesResponse.ok) {
      const services = await servicesResponse.json();
      console.log(`Found ${services.data.length} existing services`);
      
      // Delete badge services (those with €0 price and badge-related names)
      const badgeServices = services.data.filter(service => 
        service.price === '0.00' || 
        service.name?.toLowerCase().includes('badge') ||
        service.description?.toLowerCase().includes('badge')
      );
      
      console.log(`Found ${badgeServices.length} badge services to remove`);
      
      for (const service of badgeServices) {
        const deleteResponse = await fetch(`${DIRECTUS_URL}/items/services/${service.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (deleteResponse.ok) {
          console.log(`✅ Deleted badge service: ${service.name || 'Unnamed'}`);
        } else {
          console.log(`❌ Failed to delete service ${service.id}`);
        }
      }
    }
    
    // Step 2: Clean up broken junction table entries
    console.log('\n🧹 Step 2: Cleaning up broken junction table entries...');
    
    const junctionsResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services?filter[_or][0][stylist_profiles_id][_null]=true&filter[_or][1][services_id][_null]=true`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (junctionsResponse.ok) {
      const junctions = await junctionsResponse.json();
      console.log(`Found ${junctions.data.length} broken junction entries`);
      
      for (const junction of junctions.data) {
        const deleteResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles_services/${junction.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (deleteResponse.ok) {
          console.log(`✅ Deleted broken junction entry ${junction.id}`);
        }
      }
    }
    
    // Step 3: Create service templates
    console.log('\n📋 Step 3: Creating service templates...');
    
    for (const template of SERVICE_TEMPLATES) {
      const serviceData = {
        name: template.name,
        description: template.description,
        price: template.basePrice.toString(),
        currency: 'EUR',
        price_is_from: false,
        duration_minutes: template.duration,
        is_active: true,
        buffer_time_after: 15,
        requires_confirmation: false,
        service_category: template.category,
        tags: template.tags,
        is_popular: false,
        display_order: 1,
        service_type: 'template',
        difficulty_level: template.difficulty,
        is_customizable: template.isCustomizable
      };
      
      const createResponse = await fetch(`${DIRECTUS_URL}/items/services`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(serviceData)
      });
      
      if (createResponse.ok) {
        const createdService = await createResponse.json();
        console.log(`✅ Created template: ${template.name} (ID: ${createdService.data.id})`);
      } else {
        const errorText = await createResponse.text();
        console.log(`❌ Failed to create template ${template.name}:`, errorText);
      }
    }
    
    // Step 4: Verify the results
    console.log('\n✅ Step 4: Verifying results...');
    
    const finalServicesResponse = await fetch(`${DIRECTUS_URL}/items/services?filter[service_type][_eq]=template&sort=name`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (finalServicesResponse.ok) {
      const finalServices = await finalServicesResponse.json();
      console.log(`\n📊 Final Results:`);
      console.log(`- Total template services created: ${finalServices.data.length}`);
      console.log(`- Services by category:`);
      
      const categories = {};
      finalServices.data.forEach(service => {
        const category = service.service_category || 'Uncategorized';
        categories[category] = (categories[category] || 0) + 1;
      });
      
      Object.entries(categories).forEach(([category, count]) => {
        console.log(`  ${category}: ${count} services`);
      });
      
      console.log(`\n📋 Template Services:`);
      finalServices.data.forEach((service, index) => {
        console.log(`${index + 1}. ${service.name} - €${service.price} (${service.duration_minutes}min)`);
      });
    }
    
    console.log('\n🎉 Service template system implementation completed!');
    console.log('\nNext steps:');
    console.log('1. Update frontend to use service templates');
    console.log('2. Create template selection UI');
    console.log('3. Implement service variation system');
    console.log('4. Add service management dashboard');
    
  } catch (error) {
    console.error('❌ Implementation failed:', error);
  }
}

implementServiceTemplates();


