#!/usr/bin/env node

/**
 * Test Services Display Logic - Detailed
 * Debug the exact issue with services display
 */

// Simulate the data structure from the API
const mockStylistData = {
  stylist: {
    id: 521,
    business_name: "Test Stylist",
    services: [
      {
        services_id: {
          id: 104,
          name: "Box Braids (Small)",
          price: 100.00,
          description: "Small box braids for a neat, professional look"
        }
      },
      {
        services_id: {
          id: 113,
          name: "Cornrows",
          price: 60.00,
          description: "Traditional cornrows in various patterns"
        }
      }
    ]
  },
  profile: {
    first_name: "Test",
    last_name: "Stylist"
  }
};

// Simulate the transformation logic from UnifiedStylistGrid
function transformStylistData(stylistWithProfile) {
  const { stylist, profile } = stylistWithProfile;
  
  return {
    id: String(stylist.id),
    name: stylist.business_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown Stylist',
    services: stylist.services?.map((s) => s.services_id).filter((s) => s !== null && s !== undefined) || [],
    specialties: stylist.badges || []
  };
}

console.log('🧪 Testing services display logic - Detailed...\n');

// Step 1: Transform the data
const transformedStylist = transformStylistData(mockStylistData);
console.log('1. Transformed stylist data:');
console.log('   Name:', transformedStylist.name);
console.log('   Services:', JSON.stringify(transformedStylist.services, null, 2));
console.log('   Services length:', transformedStylist.services?.length || 0);
console.log('   Specialties:', transformedStylist.specialties);
console.log('   Specialties length:', transformedStylist.specialties?.length || 0);

// Step 2: Check the condition logic
const hasServices = transformedStylist.services && transformedStylist.services.length > 0;
const hasSpecialties = transformedStylist.specialties && transformedStylist.specialties.length > 0;
const shouldShow = hasServices || hasSpecialties;

console.log('\n2. Condition checks:');
console.log('   hasServices:', hasServices);
console.log('   hasSpecialties:', hasSpecialties);
console.log('   shouldShow:', shouldShow);

if (shouldShow) {
  console.log('\n3. Services that would be displayed:');
  const servicesToShow = (transformedStylist.specialties || transformedStylist.services || []).slice(0, 6);
  console.log('   servicesToShow array:', servicesToShow);
  console.log('   servicesToShow length:', servicesToShow.length);
  
  servicesToShow.forEach((item, index) => {
    const serviceName = typeof item === 'string' ? item : (item?.name || 'Service');
    console.log(`   ${index + 1}. ${serviceName} (type: ${typeof item})`);
  });
} else {
  console.log('\n3. No services would be displayed');
}

console.log('\n✅ Detailed test completed!');
