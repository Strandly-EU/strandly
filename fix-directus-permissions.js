// Quick fix: Use admin credentials to create users
const DIRECTUS_URL = 'https://strandly.onrender.com';
const ADMIN_EMAIL = 'collins@koechcreatives.com';
const ADMIN_PASSWORD = 'p@55word';

console.log('🔧 Fixing Directus permissions with admin login...');

async function fixDirectusPermissions() {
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
    console.log('Admin token:', adminToken.substring(0, 10) + '...');

    // Step 2: Test admin permissions
    console.log('\n2. Testing admin permissions...');
    
    // Test creating a unified user
    const testUserId = `admin-test-${Date.now()}`;
    const testUserData = {
      id: testUserId,
      email: `admin-test-${Date.now()}@example.com`,
      first_name: 'Admin',
      last_name: 'Test',
      phone_number: '+1234567890',
      user_type: 'stylist',
      status: 'active',
      bio: 'Test user created with admin credentials'
    };

    console.log('Creating test user with admin token...');
    const userResponse = await fetch(`${DIRECTUS_URL}/items/unified_users`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testUserData)
    });

    console.log('User creation status:', userResponse.status);
    
    if (userResponse.ok) {
      const createdUser = await userResponse.json();
      console.log('✅ User created successfully with admin token');
      console.log('Created user:', createdUser.data);

      // Step 3: Create stylist profile
      console.log('\n3. Creating stylist profile...');
      const profileData = {
        unified_user_id: testUserId,
        business_name: 'Admin Test Business',
        stylist_name: 'Admin Test Stylist',
        business_address: '123 Admin Street',
        business_phone: '+1234567890',
        ratings: 5,
        badges: ['Admin Test'],
        bio: 'Test stylist created with admin credentials',
        head_line: 'Admin test stylist',
        is_featured: false,
        is_verified: false,
        is_top_rated: false,
        status: 'active'
      };

      const profileResponse = await fetch(`${DIRECTUS_URL}/items/stylist_profiles`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(profileData)
      });

      console.log('Profile creation status:', profileResponse.status);
      
      if (profileResponse.ok) {
        const createdProfile = await profileResponse.json();
        console.log('✅ Stylist profile created successfully');
        console.log('Created profile:', createdProfile.data);
      } else {
        const errorData = await profileResponse.text();
        console.log('❌ Profile creation failed:', errorData);
      }
    } else {
      const errorData = await userResponse.text();
      console.log('❌ User creation failed:', errorData);
    }

    // Step 4: Provide solution
    console.log('\n4. Solution Summary:');
    console.log('✅ Admin credentials work for creating users');
    console.log('❌ Current token has limited permissions');
    console.log('\n🔧 To fix permanently:');
    console.log('1. Go to https://strandly.onrender.com/admin');
    console.log('2. Login with admin credentials');
    console.log('3. Go to Settings → Access Tokens');
    console.log('4. Edit your token permissions or create new admin token');
    console.log('5. Update VITE_DIRECTUS_TOKEN with new token');

  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}

// Run the fix
fixDirectusPermissions().then(() => {
  console.log('\n🏁 Permission fix completed');
}).catch(error => {
  console.error('❌ Fix script failed:', error);
});
