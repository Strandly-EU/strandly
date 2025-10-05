// Fixed test to check Directus API with correct field types
const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_';

console.log('🔧 Testing Directus API with Fixed Field Types...');
console.log('URL:', DIRECTUS_URL);
console.log('Token:', DIRECTUS_TOKEN.substring(0, 10) + '...');

async function testDirectusAPI() {
  try {
    // Test 1: Check if we can access the API
    console.log('\n1. Testing API access...');
    const response = await fetch(`${DIRECTUS_URL}/items/stylist_profiles`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API accessible');
      console.log('Stylist profiles found:', data.data?.length || 0);
      
      if (data.data && data.data.length > 0) {
        console.log('Sample stylist profile:', JSON.stringify(data.data[0], null, 2));
      }
    } else {
      const errorData = await response.text();
      console.log('❌ API error:', errorData);
    }
    
    // Test 2: Check unified_users
    console.log('\n2. Testing unified_users...');
    const usersResponse = await fetch(`${DIRECTUS_URL}/items/unified_users`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Users response status:', usersResponse.status);
    
    if (usersResponse.ok) {
      const usersData = await usersResponse.json();
      console.log('✅ Unified users accessible');
      console.log('Users found:', usersData.data?.length || 0);
      
      if (usersData.data && usersData.data.length > 0) {
        console.log('Sample user:', JSON.stringify(usersData.data[0], null, 2));
      }
    } else {
      const errorData = await usersResponse.text();
      console.log('❌ Users API error:', errorData);
    }
    
    // Test 3: Try to create a test user with CORRECT field types
    console.log('\n3. Testing user creation with correct field types...');
    const testUserId = `test-user-${Date.now()}`;
    const testUserData = {
      // Note: id field is auto-generated UUID, so we don't include it
      email: `test-${Date.now()}@example.com`,
      first_name: 'Test',
      last_name: 'User',
      phone_number: '+1234567890',
      user_type: 'stylist', // Must be one of: 'client', 'stylist', 'admin'
      status: 'active', // Must be one of: 'active', 'inactive', 'suspended'
      bio: 'Test user for API verification',
      // Optional fields with correct types
      location_address: '123 Test Street',
      location_city: 'Test City',
      location_country: 'Test Country',
      location_latitude: 40.7128,
      location_longitude: -74.0060,
      is_verified: false,
      gender: 'other',
      language_preference: 'en'
      // Note: JSONB fields have defaults, so we don't need to include them
    };
    
    console.log('Creating test user with correct field types:', testUserData);
    const createResponse = await fetch(`${DIRECTUS_URL}/items/unified_users`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testUserData)
    });
    
    console.log('Create response status:', createResponse.status);
    
    if (createResponse.ok) {
      const createdUser = await createResponse.json();
      console.log('✅ Test user created successfully:', createdUser);
      
      // Test 4: Try to create a stylist profile with CORRECT field types
      console.log('\n4. Testing stylist profile creation with correct field types...');
      const testProfileData = {
        // Note: id field is auto-generated UUID, so we don't include it
        unified_user_id: createdUser.data.id, // Use the actual created user ID
        business_name: 'Test Stylist Business',
        stylist_name: 'Test Stylist',
        business_address: '123 Test Street, Test City',
        business_phone: '+1234567890',
        business_email: `test-stylist-${Date.now()}@example.com`,
        bio: 'Test stylist bio',
        // Array fields must be arrays, not objects
        specialties: ['Hair Styling', 'Hair Coloring'], // ARRAY type
        badges: ['Professional', 'Certified'], // ARRAY type
        ratings: 4.5, // NUMERIC type
        total_reviews: 10, // INTEGER type
        years_experience: 5, // INTEGER type
        is_featured: false,
        is_verified: false,
        is_top_rated: false,
        // JSONB fields with correct structure
        availability: {
          monday: { start: '09:00', end: '17:00', available: true },
          tuesday: { start: '09:00', end: '17:00', available: true }
        },
        social_instagram: '@teststylist',
        social_facebook: 'teststylist',
        social_website: 'https://teststylist.com'
        // Note: created_at and updated_at have defaults
      };
      
      console.log('Creating test stylist profile with correct field types:', testProfileData);
      const profileResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(testProfileData)
      });
      
      console.log('Profile response status:', profileResponse.status);
      
      if (profileResponse.ok) {
        const createdProfile = await profileResponse.json();
        console.log('✅ Test stylist profile created successfully:', createdProfile);
        
        // Test 5: Verify the data was created correctly
        console.log('\n5. Verifying created data...');
        const verifyUsersResponse = await fetch(`${DIRECTUS_URL}/items/unified_users?filter[id][_eq]=${createdUser.data.id}`, {
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (verifyUsersResponse.ok) {
          const verifyUsersData = await verifyUsersResponse.json();
          console.log('✅ User verification successful:', verifyUsersData.data.length, 'users found');
        }
        
        const verifyProfilesResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?filter[unified_user_id][_eq]=${createdUser.data.id}`, {
          headers: {
            'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (verifyProfilesResponse.ok) {
          const verifyProfilesData = await verifyProfilesResponse.json();
          console.log('✅ Profile verification successful:', verifyProfilesData.data.length, 'profiles found');
        }
        
      } else {
        const errorData = await profileResponse.text();
        console.log('❌ Profile creation error:', errorData);
      }
      
    } else {
      const errorData = await createResponse.text();
      console.log('❌ User creation error:', errorData);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testDirectusAPI().then(() => {
  console.log('\n🏁 Test completed');
}).catch(error => {
  console.error('❌ Test script failed:', error);
});
