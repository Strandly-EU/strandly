// Fix admin policy assignment
const DIRECTUS_URL = 'https://strandly.onrender.com';
const ADMIN_EMAIL = 'collins@koechcreatives.com';
const ADMIN_PASSWORD = 'p@55word';

console.log('🔧 Fixing admin policy assignment...');

async function fixAdminPolicy() {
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

    // Step 2: Get current user info
    console.log('\n2. Getting current user info...');
    const userResponse = await fetch(`${DIRECTUS_URL}/users/me`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (userResponse.ok) {
      const userData = await userResponse.json();
      console.log('Current user:', {
        id: userData.data.id,
        email: userData.data.email,
        role: userData.data.role,
        status: userData.data.status
      });
    }

    // Step 3: Check policies
    console.log('\n3. Checking policies...');
    const policiesResponse = await fetch(`${DIRECTUS_URL}/policies`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (policiesResponse.ok) {
      const policies = await policiesResponse.json();
      console.log('Available policies:', policies.data.map(p => ({
        id: p.id,
        name: p.name,
        key: p.key,
        icon: p.icon
      })));
    }

    // Step 4: Check role policies
    console.log('\n4. Checking role policies...');
    const rolePoliciesResponse = await fetch(`${DIRECTUS_URL}/roles/5f69e608-d5d3-418f-abb8-2977137ca2c5`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (rolePoliciesResponse.ok) {
      const roleData = await rolePoliciesResponse.json();
      console.log('Administrator role policies:', roleData.data.policies);
    }

    // Step 5: Try to assign the policy to the role
    console.log('\n5. Assigning policy to Administrator role...');
    
    // First, let's get the policy ID from the permissions we saw earlier
    const policyId = 'bfbbb33c-8db4-4092-89c5-050e8e62e249'; // From the permissions output
    
    const assignPolicyResponse = await fetch(`${DIRECTUS_URL}/roles/5f69e608-d5d3-418f-abb8-2977137ca2c5`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        policies: [policyId]
      })
    });

    if (assignPolicyResponse.ok) {
      console.log('✅ Policy assigned to Administrator role');
    } else {
      const errorData = await assignPolicyResponse.text();
      console.log('❌ Failed to assign policy:', errorData);
    }

    // Step 6: Test user creation again
    console.log('\n6. Testing user creation after policy assignment...');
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

    const testUserResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testUserData)
    });

    console.log('User creation status:', testUserResponse.status);
    
    if (testUserResponse.ok) {
      const createdUser = await testUserResponse.json();
      console.log('✅ User created successfully!');
      console.log('Created user:', createdUser.data);
    } else {
      const errorData = await testUserResponse.text();
      console.log('❌ User creation still failed:', errorData);
    }

  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}

// Run the fix
fixAdminPolicy().then(() => {
  console.log('\n🏁 Policy fix completed');
}).catch(error => {
  console.error('❌ Fix script failed:', error);
});
