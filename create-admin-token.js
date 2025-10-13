// Create a new admin token with correct permissions
const DIRECTUS_URL = 'https://strandly.onrender.com';
const ADMIN_EMAIL = 'collins@koechcreatives.com';
const ADMIN_PASSWORD = 'p@55word';

console.log('🔧 Creating new admin token with correct permissions...');

async function createAdminToken() {
  try {
    // Step 1: Login as admin
    console.log('\n1. Logging in as admin...');
    const loginResponse = await fetch(`${DIRECTUS_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD
      })
    });

    if (!loginResponse.ok) {
      throw new Error(`Admin login failed: ${loginResponse.status}`);
    }

    const loginData = await loginResponse.json();
    const adminToken = loginData.data.access_token;
    console.log('✅ Admin login successful');

    // Step 2: Create a new access token with admin permissions
    console.log('\n2. Creating new access token...');
    const tokenData = {
      name: 'Strandly Admin Token - Full Access',
      description: 'Full access token for Strandly admin operations',
      expires_on: null, // No expiration
      scope: ['*'], // Full scope
      ip_allowlist: [], // No IP restrictions
      user: '217a03ed-af5c-4115-a724-0949cb3fd95e' // Admin user ID
    };

    const createTokenResponse = await fetch(`${DIRECTUS_URL}/access-tokens`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(tokenData)
    });

    if (createTokenResponse.ok) {
      const newTokenData = await createTokenResponse.json();
      console.log('✅ New admin token created successfully!');
      console.log('Token ID:', newTokenData.data.id);
      console.log('Token (first 20 chars):', newTokenData.data.token.substring(0, 20) + '...');
      console.log('\n🔑 NEW ADMIN TOKEN:');
      console.log(newTokenData.data.token);
      console.log('\n📝 Update your environment variables with this token:');
      console.log('VITE_DIRECTUS_TOKEN=' + newTokenData.data.token);
    } else {
      const errorData = await createTokenResponse.text();
      console.log('❌ Failed to create token:', errorData);
    }

    // Step 3: Test the new token
    if (createTokenResponse.ok) {
      const newTokenData = await createTokenResponse.json();
      const newToken = newTokenData.data.token;
      
      console.log('\n3. Testing new token...');
      const testResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${newToken}`,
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
          bio: 'Test user created with new admin token'
        })
      });

      console.log('Test user creation status:', testResponse.status);
      
      if (testResponse.ok) {
        const createdUser = await testResponse.json();
        console.log('✅ User created successfully with new token!');
        console.log('Created user:', createdUser.data);
      } else {
        const errorData = await testResponse.text();
        console.log('❌ User creation failed with new token:', errorData);
      }
    }

  } catch (error) {
    console.error('❌ Token creation failed:', error);
  }
}

// Run the script
createAdminToken().then(() => {
  console.log('\n🏁 Token creation completed');
}).catch(error => {
  console.error('❌ Script failed:', error);
});
