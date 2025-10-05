// Simple test to check Directus API
const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_';

console.log('🔧 Testing Directus API...');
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
    
    // Test 3: Try to create a test user
    console.log('\n3. Testing user creation...');
    const testUserId = `test-user-${Date.now()}`;
    const testUserData = {
      id: testUserId,
      email: `test-${Date.now()}@example.com`,
      first_name: 'Test',
      last_name: 'User',
      phone_number: '+1234567890',
      user_type: 'stylist',
      status: 'active',
      bio: 'Test user for API verification'
    };
    
    console.log('Creating test user:', testUserData);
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
      
      // Test 4: Try to create a stylist profile
      console.log('\n4. Testing stylist profile creation...');
      const testProfileData = {
        unified_user_id: testUserId,
        business_name: 'Test Stylist Business',
        stylist_name: 'Test Stylist',
        business_address: '123 Test Street',
        business_phone: '+1234567890',
        ratings: 5,
        badges: ['Test Badge'],
        bio: 'Test stylist bio',
        head_line: 'Test head line',
        is_featured: false,
        is_verified: false,
        is_top_rated: false,
        status: 'active'
      };
      
      console.log('Creating test stylist profile:', testProfileData);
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
