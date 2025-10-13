// Test current token permissions
const DIRECTUS_URL = 'https://strandly.onrender.com';
const CURRENT_TOKEN = 'hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN';

console.log('🔧 Testing current token permissions...');

async function testTokenPermissions() {
  try {
    // Test 1: Check if token is valid
    console.log('\n1. Testing token validity...');
    const meResponse = await fetch(`${DIRECTUS_URL}/users/me`, {
      headers: {
        'Authorization': `Bearer ${CURRENT_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    if (meResponse.ok) {
      const userData = await meResponse.json();
      console.log('✅ Token is valid');
      console.log('User:', userData.data.email, 'Role:', userData.data.role);
    } else {
      console.log('❌ Token is invalid:', meResponse.status);
      return;
    }

    // Test 2: Check what collections are accessible
    console.log('\n2. Testing collection access...');
    const collectionsResponse = await fetch(`${DIRECTUS_URL}/collections`, {
      headers: {
        'Authorization': `Bearer ${CURRENT_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    if (collectionsResponse.ok) {
      const collections = await collectionsResponse.json();
      console.log('✅ Collections accessible:', collections.data.map(c => c.collection));
    } else {
      console.log('❌ Cannot access collections:', collectionsResponse.status);
    }

    // Test 3: Test user_profiles access
    console.log('\n3. Testing user_profiles access...');
    
    // Try to read user_profiles
    const readResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles?limit=1`, {
      headers: {
        'Authorization': `Bearer ${CURRENT_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Read user_profiles status:', readResponse.status);
    if (readResponse.ok) {
      const data = await readResponse.json();
      console.log('✅ Can read user_profiles, found', data.data.length, 'records');
    } else {
      const errorData = await readResponse.text();
      console.log('❌ Cannot read user_profiles:', errorData);
    }

    // Try to create user_profiles
    const createResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CURRENT_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: `test-${Date.now()}`,
        email: `test-${Date.now()}@example.com`,
        first_name: 'Test',
        last_name: 'User',
        phone_number: '+1234567890',
        user_type: 'stylist',
        status: 'active',
        bio: 'Test user'
      })
    });

    console.log('Create user_profiles status:', createResponse.status);
    if (createResponse.ok) {
      const data = await createResponse.json();
      console.log('✅ Can create user_profiles:', data.data);
    } else {
      const errorData = await createResponse.text();
      console.log('❌ Cannot create user_profiles:', errorData);
    }

    // Test 4: Test stylist_profiles access
    console.log('\n4. Testing stylist_profiles access...');
    
    const stylistReadResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles?limit=1`, {
      headers: {
        'Authorization': `Bearer ${CURRENT_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Read stylist_profiles status:', stylistReadResponse.status);
    if (stylistReadResponse.ok) {
      const data = await stylistReadResponse.json();
      console.log('✅ Can read stylist_profiles, found', data.data.length, 'records');
    } else {
      const errorData = await stylistReadResponse.text();
      console.log('❌ Cannot read stylist_profiles:', errorData);
    }

    // Test 5: Check if we can use the public policy
    console.log('\n5. Testing with public policy...');
    
    // Try to create with public policy
    const publicCreateResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CURRENT_TOKEN}`,
        'Content-Type': 'application/json',
        'X-Policy': 'abf8a154-5b1c-4a46-ac9c-7300570f4f17' // Public policy ID
      },
      body: JSON.stringify({
        id: `public-test-${Date.now()}`,
        email: `public-test-${Date.now()}@example.com`,
        first_name: 'Public',
        last_name: 'Test',
        phone_number: '+1234567890',
        user_type: 'stylist',
        status: 'active',
        bio: 'Public test user'
      })
    });

    console.log('Create with public policy status:', publicCreateResponse.status);
    if (publicCreateResponse.ok) {
      const data = await publicCreateResponse.json();
      console.log('✅ Can create with public policy:', data.data);
    } else {
      const errorData = await publicCreateResponse.text();
      console.log('❌ Cannot create with public policy:', errorData);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testTokenPermissions().then(() => {
  console.log('\n🏁 Permission test completed');
}).catch(error => {
  console.error('❌ Test script failed:', error);
});
