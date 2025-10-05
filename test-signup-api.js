// Test script to verify signup API calls work
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.VITE_DIRECTUS_TOKEN || process.env.VITE_DIRECTUS_STATIC_TOKEN;

async function testSignupAPI() {
  console.log('🧪 Testing signup API calls...');
  
  // Test data
  const testUser = {
    id: 'test-user-' + Date.now(),
    email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    phone_number: '+1234567890',
    user_type: 'stylist',
    status: 'active',
    bio: 'Test stylist bio'
  };

  const testStylistProfile = {
    unified_user_id: testUser.id,
    business_name: 'Test Business',
    stylist_name: 'Test Stylist',
    business_address: '123 Test St',
    business_phone: '+1234567890',
    ratings: 5,
    badges: ['Test Badge'],
    bio: 'Test stylist bio',
    head_line: 'Test Headline',
    is_featured: false,
    is_verified: false,
    is_top_rated: false,
    status: 'active'
  };

  try {
    // Test 1: Create unified user
    console.log('1️⃣ Testing unified user creation...');
    const userResponse = await fetch(`${DIRECTUS_URL}/items/unified_users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      },
      body: JSON.stringify(testUser)
    });

    if (!userResponse.ok) {
      const errorData = await userResponse.json();
      throw new Error(`User creation failed: ${userResponse.status} - ${JSON.stringify(errorData)}`);
    }

    const userResult = await userResponse.json();
    console.log('✅ Unified user created:', userResult);

    // Test 2: Create stylist profile
    console.log('2️⃣ Testing stylist profile creation...');
    const stylistResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      },
      body: JSON.stringify(testStylistProfile)
    });

    if (!stylistResponse.ok) {
      const errorData = await stylistResponse.json();
      throw new Error(`Stylist profile creation failed: ${stylistResponse.status} - ${JSON.stringify(errorData)}`);
    }

    const stylistResult = await stylistResponse.json();
    console.log('✅ Stylist profile created:', stylistResult);

    console.log('🎉 All API tests passed!');

  } catch (error) {
    console.error('❌ API test failed:', error);
  }
}

testSignupAPI();
