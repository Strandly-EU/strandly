// Test script to verify stylist creation in Directus
import { simpleDirectusApi } from './src/lib/simple-directus-api.js';

const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.VITE_DIRECTUS_TOKEN || process.env.VITE_DIRECTUS_STATIC_TOKEN;

console.log('🔧 Testing Stylist Creation in Directus...');
console.log('Directus URL:', DIRECTUS_URL);
console.log('Token:', DIRECTUS_TOKEN ? `${DIRECTUS_TOKEN.substring(0, 10)}...` : 'MISSING');

async function testStylistCreation() {
  try {
    console.log('\n1. Testing Directus connection...');
    
    // Test 1: Check if we can fetch existing stylists
    console.log('📊 Fetching existing stylists...');
    const existingStylists = await simpleDirectusApi.getStylists();
    console.log(`✅ Found ${existingStylists.length} existing stylists`);
    
    if (existingStylists.length > 0) {
      console.log('Sample stylist:', JSON.stringify(existingStylists[0], null, 2));
    }
    
    // Test 2: Try to create a test unified user
    console.log('\n2. Testing unified user creation...');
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
    const unifiedUser = await simpleDirectusApi.createUnifiedUser(testUserData);
    
    if (unifiedUser) {
      console.log('✅ Unified user created successfully:', unifiedUser);
      
      // Test 3: Try to create a test stylist profile
      console.log('\n3. Testing stylist profile creation...');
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
      const stylistProfile = await simpleDirectusApi.createStylistProfile(testProfileData);
      
      if (stylistProfile) {
        console.log('✅ Stylist profile created successfully:', stylistProfile);
        
        // Test 4: Verify the data was created
        console.log('\n4. Verifying created data...');
        const updatedStylists = await simpleDirectusApi.getStylists();
        const testStylist = updatedStylists.find(s => s.stylist.unified_user_id === testUserId);
        
        if (testStylist) {
          console.log('✅ Test stylist found in database:', testStylist);
        } else {
          console.log('❌ Test stylist not found in database');
        }
      } else {
        console.log('❌ Failed to create stylist profile');
      }
    } else {
      console.log('❌ Failed to create unified user');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Error details:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testStylistCreation().then(() => {
  console.log('\n🏁 Test completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Test script failed:', error);
  process.exit(1);
});
