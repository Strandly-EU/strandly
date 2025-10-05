// Test script to check token permissions
const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_';

console.log('🔧 Testing Token Permissions...');
console.log('URL:', DIRECTUS_URL);
console.log('Token:', DIRECTUS_TOKEN.substring(0, 10) + '...');

async function testTokenPermissions() {
  try {
    // Test 1: Check server info
    console.log('\n1. Testing server info...');
    const serverResponse = await fetch(`${DIRECTUS_URL}/server/info`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Server info status:', serverResponse.status);
    if (serverResponse.ok) {
      const serverData = await serverResponse.json();
      console.log('✅ Server accessible');
      console.log('Directus version:', serverData.data?.version);
    }

    // Test 2: Check collections list
    console.log('\n2. Testing collections access...');
    const collectionsResponse = await fetch(`${DIRECTUS_URL}/collections`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Collections status:', collectionsResponse.status);
    if (collectionsResponse.ok) {
      const collectionsData = await collectionsResponse.json();
      console.log('✅ Collections accessible');
      console.log('Available collections:', collectionsData.data?.map(c => c.collection).filter(c => 
        c.includes('unified') || c.includes('stylist') || c.includes('client')
      ));
    }

    // Test 3: Check specific collection permissions
    console.log('\n3. Testing collection permissions...');
    
    const collections = ['unified_users', 'stylist_profiles', 'client_profiles'];
    
    for (const collection of collections) {
      console.log(`\nTesting ${collection}:`);
      
      // Test READ permission
      const readResponse = await fetch(`${DIRECTUS_URL}/items/${collection}`, {
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      console.log(`  READ: ${readResponse.status} ${readResponse.status === 200 ? '✅' : '❌'}`);
      
      // Test CREATE permission
      const createResponse = await fetch(`${DIRECTUS_URL}/items/${collection}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          // Minimal test data
          id: `test-${Date.now()}`,
          ...(collection === 'unified_users' ? {
            email: 'test@example.com',
            first_name: 'Test',
            last_name: 'User',
            user_type: 'stylist',
            status: 'active'
          } : {}),
          ...(collection === 'stylist_profiles' ? {
            unified_user_id: `test-${Date.now()}`,
            business_name: 'Test Business',
            stylist_name: 'Test Stylist',
            status: 'active'
          } : {}),
          ...(collection === 'client_profiles' ? {
            unified_user_id: `test-${Date.now()}`,
            preferences: {}
          } : {})
        })
      });
      console.log(`  CREATE: ${createResponse.status} ${createResponse.status === 201 ? '✅' : '❌'}`);
      
      if (!createResponse.ok) {
        const errorData = await createResponse.text();
        console.log(`  Error: ${errorData}`);
      }
    }

    // Test 4: Check token info
    console.log('\n4. Testing token info...');
    const meResponse = await fetch(`${DIRECTUS_URL}/users/me`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('User info status:', meResponse.status);
    if (meResponse.ok) {
      const userData = await meResponse.json();
      console.log('✅ Token user info accessible');
      console.log('User role:', userData.data?.role?.name);
      console.log('User permissions:', userData.data?.role?.admin_access ? 'Admin' : 'Limited');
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
