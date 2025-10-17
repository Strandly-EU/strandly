#!/usr/bin/env node

/**
 * Test Services Display Logic
 * Simulate the exact data flow to find the issue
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

// Simulate the display logic from StylistCard
function shouldShowServices(stylist) {
  return (stylist.services && stylist.services.length > 0) || (stylist.specialties && stylist.specialties.length > 0);
}

function getServiceName(item) {
  return typeof item === 'string' ? item : (item?.name || 'Service');
}

console.log('🧪 Testing services display logic...\n');

// Step 1: Transform the data
const transformedStylist = transformStylistData(mockStylistData);
console.log('1. Transformed stylist data:');
console.log('   Name:', transformedStylist.name);
console.log('   Services:', transformedStylist.services);
console.log('   Services length:', transformedStylist.services?.length || 0);
console.log('   Specialties:', transformedStylist.specialties);
console.log('   Specialties length:', transformedStylist.specialties?.length || 0);

// Step 2: Check if services should be shown
const shouldShow = shouldShowServices(transformedStylist);
console.log('\n2. Should show services?', shouldShow);

if (shouldShow) {
  console.log('\n3. Services that would be displayed:');
  const servicesToShow = (transformedStylist.specialties || transformedStylist.services || []).slice(0, 6);
  servicesToShow.forEach((item, index) => {
    const serviceName = getServiceName(item);
    console.log(`   ${index + 1}. ${serviceName}`);
  });
} else {
  console.log('\n3. No services would be displayed');
}

console.log('\n✅ Test completed!');