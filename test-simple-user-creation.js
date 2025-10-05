// Simple test to create just a unified user
const DIRECTUS_URL = 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = 'BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_';

console.log('🔧 Testing Simple User Creation...');
console.log('URL:', DIRECTUS_URL);
console.log('Token:', DIRECTUS_TOKEN.substring(0, 10) + '...');

async function testSimpleUserCreation() {
  try {
    // Test 1: Create a simple unified user
    console.log('\n1. Creating simple unified user...');
    const testUserData = {
      email: `simple-test-${Date.now()}@example.com`,
      first_name: 'Simple',
      last_name: 'Test',
      user_type: 'stylist',
      status: 'active'
    };
    
    console.log('User data:', testUserData);
    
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
      console.log('✅ Simple user created successfully!');
      console.log('Created user ID:', createdUser.data.id);
      console.log('Created user data:', JSON.stringify(createdUser.data, null, 2));
      
      // Test 2: Try to read the user back
      console.log('\n2. Reading back the created user...');
      const readResponse = await fetch(`${DIRECTUS_URL}/items/unified_users/${createdUser.data.id}`, {
        headers: {
          'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (readResponse.ok) {
        const userData = await readResponse.json();
        console.log('✅ User read back successfully!');
        console.log('User data:', JSON.stringify(userData.data, null, 2));
      } else {
        const errorData = await readResponse.text();
        console.log('❌ Error reading user:', errorData);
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
testSimpleUserCreation().then(() => {
  console.log('\n🏁 Simple test completed');
}).catch(error => {
  console.error('❌ Test script failed:', error);
});
