// Comprehensive fix for user_profiles permissions
const DIRECTUS_URL = 'https://strandly.onrender.com';
const ADMIN_EMAIL = 'collins@koechcreatives.com';
const ADMIN_PASSWORD = 'p@55word';

console.log('🔧 Fixing user_profiles permissions...');

async function fixUserProfilesPermissions() {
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

    // Step 2: Check current permissions for user_profiles
    console.log('\n2. Checking current permissions...');
    
    const permissionsResponse = await fetch(`${DIRECTUS_URL}/permissions?filter[collection][_eq]=user_profiles`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (permissionsResponse.ok) {
      const permissions = await permissionsResponse.json();
      console.log('Current permissions for user_profiles:', JSON.stringify(permissions, null, 2));
    } else {
      console.log('Could not fetch permissions:', permissionsResponse.status);
    }

    // Step 3: Check roles
    console.log('\n3. Checking roles...');
    const rolesResponse = await fetch(`${DIRECTUS_URL}/roles`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (rolesResponse.ok) {
      const roles = await rolesResponse.json();
      console.log('Available roles:', roles.data.map(r => ({ id: r.id, name: r.name, admin_access: r.admin_access })));
    }

    // Step 4: Check if user_profiles collection exists
    console.log('\n4. Checking collections...');
    const collectionsResponse = await fetch(`${DIRECTUS_URL}/collections`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (collectionsResponse.ok) {
      const collections = await collectionsResponse.json();
      const userProfilesCollection = collections.data.find(c => c.collection === 'user_profiles');
      if (userProfilesCollection) {
        console.log('✅ user_profiles collection exists:', userProfilesCollection);
      } else {
        console.log('❌ user_profiles collection not found');
        console.log('Available collections:', collections.data.map(c => c.collection));
      }
    }

    // Step 5: Try to create permissions for the Administrator role
    console.log('\n5. Creating permissions for Administrator role...');
    
    // First, get the Administrator role ID
    const adminRoleResponse = await fetch(`${DIRECTUS_URL}/roles?filter[name][_eq]=Administrator`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (adminRoleResponse.ok) {
      const adminRoles = await adminRoleResponse.json();
      if (adminRoles.data.length > 0) {
        const adminRoleId = adminRoles.data[0].id;
        console.log('Administrator role ID:', adminRoleId);

        // Create permissions for user_profiles
        const permissions = [
          {
            role: adminRoleId,
            collection: 'user_profiles',
            action: 'create',
            permissions: {},
            validation: {},
            presets: {},
            fields: '*'
          },
          {
            role: adminRoleId,
            collection: 'user_profiles',
            action: 'read',
            permissions: {},
            validation: {},
            presets: {},
            fields: '*'
          },
          {
            role: adminRoleId,
            collection: 'user_profiles',
            action: 'update',
            permissions: {},
            validation: {},
            presets: {},
            fields: '*'
          },
          {
            role: adminRoleId,
            collection: 'user_profiles',
            action: 'delete',
            permissions: {},
            validation: {},
            presets: {},
            fields: '*'
          }
        ];

        for (const permission of permissions) {
          try {
            const createPermissionResponse = await fetch(`${DIRECTUS_URL}/permissions`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${adminToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify(permission)
            });

            if (createPermissionResponse.ok) {
              console.log(`✅ Created ${permission.action} permission for user_profiles`);
            } else {
              const errorData = await createPermissionResponse.text();
              console.log(`❌ Failed to create ${permission.action} permission:`, errorData);
            }
          } catch (error) {
            console.log(`❌ Error creating ${permission.action} permission:`, error.message);
          }
        }
      } else {
        console.log('❌ Administrator role not found');
      }
    }

    // Step 6: Test creating a user with admin token
    console.log('\n6. Testing user creation with admin token...');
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

    const userResponse = await fetch(`${DIRECTUS_URL}/items/user_profiles`, {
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
      console.log('✅ User created successfully!');
      console.log('Created user:', createdUser.data);
    } else {
      const errorData = await userResponse.text();
      console.log('❌ User creation still failed:', errorData);
    }

  } catch (error) {
    console.error('❌ Fix failed:', error);
  }
}

// Run the fix
fixUserProfilesPermissions().then(() => {
  console.log('\n🏁 Permission fix completed');
}).catch(error => {
  console.error('❌ Fix script failed:', error);
});
