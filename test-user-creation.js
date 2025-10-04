#!/usr/bin/env node

/**
 * Test script to verify user creation in Directus
 * This script helps debug why app-created users aren't appearing in Directus
 */

const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';

async function testDirectusConnection() {
  console.log('🔍 Testing Directus connection...');
  console.log('Directus URL:', DIRECTUS_URL);
  
  try {
    const response = await fetch(`${DIRECTUS_URL}/items/stylists?limit=5`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      const users = data.data || [];
      console.log('✅ Directus connection successful');
      console.log('📊 Found stylists:', users.length);
      users.forEach((user, index) => {
        console.log(`  ${index + 1}. ${user.email || 'No email'} (ID: ${user.id})`);
      });
    } else {
      console.log('❌ Directus connection failed:', response.status, response.statusText);
      const error = await response.text();
      console.log('Error details:', error);
    }
  } catch (error) {
    console.log('❌ Network error:', error.message);
  }
}

async function testUserCreation() {
  console.log('\n🧪 Testing user creation...');
  
  const testUser = {
    email: `test-${Date.now()}@example.com`,
    first_name: 'Test',
    last_name: 'User',
    clerk_user_id: `clerk_test_${Date.now()}`,
    role: 'client',
    date_created: new Date().toISOString()
  };
  
  try {
    const response = await fetch(`${DIRECTUS_URL}/items/stylists`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testUser)
    });
    
    if (response.ok) {
      const createdUser = await response.json();
      console.log('✅ Test user created successfully');
      console.log('Created user:', createdUser);
    } else {
      console.log('❌ User creation failed:', response.status, response.statusText);
      const error = await response.text();
      console.log('Error details:', error);
    }
  } catch (error) {
    console.log('❌ Network error during user creation:', error.message);
  }
}

async function main() {
  console.log('🚀 Starting Directus User Creation Test\n');
  
  await testDirectusConnection();
  await testUserCreation();
  
  console.log('\n📋 Next Steps:');
  console.log('1. Check your Directus admin panel for new users');
  console.log('2. Visit http://localhost:8083/debug/user-creation to use the debug tool');
  console.log('3. Try creating a new account through the app');
  console.log('4. Check the browser console for any errors');
}

main().catch(console.error);
