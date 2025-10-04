#!/usr/bin/env node

/**
 * Data Integrity Testing Script for Strandly Unified Data Model
 * Tests data consistency, relationships, and business rules
 */

const { createClient } = require('@supabase/supabase-js');

// Configuration
const config = {
  supabaseUrl: process.env.SUPABASE_URL || 'your-supabase-url',
  supabaseKey: process.env.SUPABASE_ANON_KEY || 'your-supabase-key',
};

const supabase = createClient(config.supabaseUrl, config.supabaseKey);

// Test results
const testResults = {
  passed: 0,
  failed: 0,
  total: 0,
  details: []
};

// Test function
async function runTest(testName, testFunction) {
  testResults.total++;
  console.log(`\n🧪 Running test: ${testName}`);
  
  try {
    await testFunction();
    testResults.passed++;
    testResults.details.push({ name: testName, status: 'PASSED' });
    console.log(`✅ ${testName} - PASSED`);
  } catch (error) {
    testResults.failed++;
    testResults.details.push({ name: testName, status: 'FAILED', error: error.message });
    console.log(`❌ ${testName} - FAILED: ${error.message}`);
  }
}

// Test 1: User-Profile Relationship Integrity
async function testUserProfileIntegrity() {
  const { data: orphanedProfiles, error } = await supabase
    .from('user_profiles')
    .select('id, user_id')
    .not('user_id', 'in', `(SELECT id FROM directus_users)`);
  
  if (error) throw error;
  
  if (orphanedProfiles.length > 0) {
    throw new Error(`Found ${orphanedProfiles.length} orphaned user profiles`);
  }
}

// Test 2: Stylist-Profile Relationship Integrity
async function testStylistProfileIntegrity() {
  const { data: orphanedStylists, error } = await supabase
    .from('stylist_profiles')
    .select('id, user_id, profile_id')
    .not('user_id', 'in', `(SELECT id FROM directus_users)`);
  
  if (error) throw error;
  
  if (orphanedStylists.length > 0) {
    throw new Error(`Found ${orphanedStylists.length} orphaned stylist profiles`);
  }
}

// Test 3: Service-Stylist Relationship Integrity
async function testServiceStylistIntegrity() {
  const { data: orphanedServices, error } = await supabase
    .from('stylist_services')
    .select('id, stylist_id')
    .not('stylist_id', 'in', `(SELECT id FROM stylist_profiles)`);
  
  if (error) throw error;
  
  if (orphanedServices.length > 0) {
    throw new Error(`Found ${orphanedServices.length} orphaned stylist services`);
  }
}

// Test 4: Portfolio-Stylist Relationship Integrity
async function testPortfolioStylistIntegrity() {
  const { data: orphanedPortfolio, error } = await supabase
    .from('stylist_portfolio')
    .select('id, stylist_id')
    .not('stylist_id', 'in', `(SELECT id FROM stylist_profiles)`);
  
  if (error) throw error;
  
  if (orphanedPortfolio.length > 0) {
    throw new Error(`Found ${orphanedPortfolio.length} orphaned portfolio items`);
  }
}

// Test 5: Booking Relationship Integrity
async function testBookingIntegrity() {
  const { data: orphanedBookings, error } = await supabase
    .from('user_bookings')
    .select('id, client_id, stylist_id')
    .not('client_id', 'in', `(SELECT id FROM directus_users)`)
    .or('stylist_id.not.in', `(SELECT id FROM stylist_profiles)`);
  
  if (error) throw error;
  
  if (orphanedBookings.length > 0) {
    throw new Error(`Found ${orphanedBookings.length} orphaned bookings`);
  }
}

// Test 6: Review Relationship Integrity
async function testReviewIntegrity() {
  const { data: orphanedReviews, error } = await supabase
    .from('user_reviews')
    .select('id, client_id, stylist_id')
    .not('client_id', 'in', `(SELECT id FROM directus_users)`)
    .or('stylist_id.not.in', `(SELECT id FROM stylist_profiles)`);
  
  if (error) throw error;
  
  if (orphanedReviews.length > 0) {
    throw new Error(`Found ${orphanedReviews.length} orphaned reviews`);
  }
}

// Test 7: Data Type Consistency
async function testDataTypeConsistency() {
  // Test UUID fields
  const { data: invalidUUIDs, error } = await supabase
    .from('user_profiles')
    .select('id, user_id')
    .not('user_id', 'is', null)
    .not('user_id', '~', '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');
  
  if (error) throw error;
  
  if (invalidUUIDs.length > 0) {
    throw new Error(`Found ${invalidUUIDs.length} invalid UUIDs in user_profiles`);
  }
}

// Test 8: Business Rule Validation
async function testBusinessRules() {
  // Test rating range (1-5)
  const { data: invalidRatings, error } = await supabase
    .from('stylist_profiles')
    .select('id, ratings')
    .or('ratings.lt', 1)
    .or('ratings.gt', 5);
  
  if (error) throw error;
  
  if (invalidRatings.length > 0) {
    throw new Error(`Found ${invalidRatings.length} invalid ratings (must be 1-5)`);
  }
}

// Test 9: Email Uniqueness
async function testEmailUniqueness() {
  const { data: duplicateEmails, error } = await supabase
    .from('directus_users')
    .select('email')
    .not('email', 'is', null);
  
  if (error) throw error;
  
  const emailCounts = {};
  duplicateEmails.forEach(user => {
    emailCounts[user.email] = (emailCounts[user.email] || 0) + 1;
  });
  
  const duplicates = Object.entries(emailCounts).filter(([email, count]) => count > 1);
  
  if (duplicates.length > 0) {
    throw new Error(`Found ${duplicates.length} duplicate emails: ${duplicates.map(([email]) => email).join(', ')}`);
  }
}

// Test 10: Required Field Validation
async function testRequiredFields() {
  // Test required user fields
  const { data: missingUserData, error } = await supabase
    .from('directus_users')
    .select('id, email, first_name, last_name')
    .or('email.is', null)
    .or('first_name.is', null)
    .or('last_name.is', null);
  
  if (error) throw error;
  
  if (missingUserData.length > 0) {
    throw new Error(`Found ${missingUserData.length} users with missing required fields`);
  }
}

// Test 11: Data Completeness
async function testDataCompleteness() {
  // Check if we have users
  const { count: userCount, error: userError } = await supabase
    .from('directus_users')
    .select('*', { count: 'exact', head: true });
  
  if (userError) throw userError;
  
  if (userCount === 0) {
    throw new Error('No users found in the system');
  }
  
  // Check if we have profiles
  const { count: profileCount, error: profileError } = await supabase
    .from('user_profiles')
    .select('*', { count: 'exact', head: true });
  
  if (profileError) throw profileError;
  
  if (profileCount === 0) {
    throw new Error('No user profiles found in the system');
  }
  
  console.log(`📊 Data completeness: ${userCount} users, ${profileCount} profiles`);
}

// Test 12: Performance Indexes
async function testPerformanceIndexes() {
  // Test if indexes exist by checking query performance
  const startTime = Date.now();
  
  const { data, error } = await supabase
    .from('user_profiles')
    .select('id, user_id, profile_type')
    .eq('profile_type', 'stylist')
    .limit(10);
  
  const endTime = Date.now();
  const queryTime = endTime - startTime;
  
  if (error) throw error;
  
  if (queryTime > 1000) { // More than 1 second
    throw new Error(`Query performance is slow: ${queryTime}ms (expected < 1000ms)`);
  }
  
  console.log(`⚡ Query performance: ${queryTime}ms`);
}

// Main test runner
async function runAllTests() {
  console.log('🔍 Starting Strandly Data Integrity Tests');
  console.log('==========================================');
  
  await runTest('User-Profile Relationship Integrity', testUserProfileIntegrity);
  await runTest('Stylist-Profile Relationship Integrity', testStylistProfileIntegrity);
  await runTest('Service-Stylist Relationship Integrity', testServiceStylistIntegrity);
  await runTest('Portfolio-Stylist Relationship Integrity', testPortfolioStylistIntegrity);
  await runTest('Booking Relationship Integrity', testBookingIntegrity);
  await runTest('Review Relationship Integrity', testReviewIntegrity);
  await runTest('Data Type Consistency', testDataTypeConsistency);
  await runTest('Business Rule Validation', testBusinessRules);
  await runTest('Email Uniqueness', testEmailUniqueness);
  await runTest('Required Field Validation', testRequiredFields);
  await runTest('Data Completeness', testDataCompleteness);
  await runTest('Performance Indexes', testPerformanceIndexes);
  
  // Print results
  console.log('\n📊 Test Results Summary');
  console.log('========================');
  console.log(`Total Tests: ${testResults.total}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);
  
  if (testResults.failed > 0) {
    console.log('\n❌ Failed Tests:');
    testResults.details
      .filter(test => test.status === 'FAILED')
      .forEach(test => {
        console.log(`  - ${test.name}: ${test.error}`);
      });
  }
  
  console.log('\n🔍 Data Integrity Test Complete!');
  
  // Exit with appropriate code
  process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run tests if this script is executed directly
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('❌ Test runner failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runAllTests,
  runTest,
  config
};
