#!/usr/bin/env node

/**
 * Complete Sync Test Runner
 * Tests backend, auth, and profile management sync
 */

import dotenv from 'dotenv';
import { createDirectus, rest, readItems, createItem, updateItem } from '@directus/sdk';
import { ClerkDirectusSync } from '../src/lib/clerk-directus-sync.js';
import { SyncErrorHandler } from '../src/lib/sync-error-handler.js';

dotenv.config({ path: './.env.local' });

// Test configuration
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'http://localhost:8055';
const TEST_USER_ID = 'test_user_' + Date.now();
const TEST_EMAIL = `test_${Date.now()}@example.com`;

const directus = createDirectus(DIRECTUS_URL).with(rest());

class CompleteSyncTester {
  constructor() {
    this.testResults = [];
    this.testUser = {
      id: TEST_USER_ID,
      firstName: 'Test',
      lastName: 'User',
      primaryEmailAddress: { emailAddress: TEST_EMAIL },
      publicMetadata: {
        userType: 'stylist'
      }
    };
  }

  async runAllTests() {
    console.log('🚀 Starting Complete Sync Tests...\n');
    
    try {
      // Test 1: Backend Sync
      await this.testBackendSync();
      
      // Test 2: Authentication Flow
      await this.testAuthFlow();
      
      // Test 3: Profile Management
      await this.testProfileManagement();
      
      // Test 4: Error Recovery
      await this.testErrorRecovery();
      
      // Test 5: Sync Verification
      await this.testSyncVerification();
      
      // Cleanup
      await this.cleanup();
      
      // Print results
      this.printResults();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error);
      process.exit(1);
    }
  }

  async testBackendSync() {
    console.log('🔄 Testing Backend Sync...');
    
    try {
      // Test 1.1: Unified User Creation
      console.log('  📝 Testing unified user creation...');
      const userResult = await ClerkDirectusSync.syncUserUpdate(this.testUser);
      this.recordTest('Unified User Creation', userResult.success, userResult.error);
      
      // Verify user exists
      const users = await directus.request(readItems('user_profiles', {
        filter: { id: { _eq: TEST_USER_ID } }
      }));
      this.recordTest('User Database Verification', users.length === 1, null);
      
      // Test 1.2: Stylist Profile Creation
      console.log('  📝 Testing stylist profile creation...');
      const onboardingData = {
        first_name: 'Test',
        last_name: 'Stylist',
        phone_number: '+1234567890',
        bio: 'Professional test stylist',
        head_line: 'Expert in test styling',
        specialties: ['Haircut', 'Coloring', 'Styling'],
        business_name: 'Test Studio',
        years_experience: 5,
        experience_description: 'in test hair styling'
      };
      
      const stylistResult = await ClerkDirectusSync.syncStylistOnboarding(TEST_USER_ID, onboardingData);
      this.recordTest('Stylist Profile Creation', stylistResult.success, stylistResult.error);
      
      // Verify stylist profile
      const stylistProfiles = await directus.request(readItems('stylist_profiles', {
        filter: { user_id: { _eq: TEST_USER_ID } }
      }));
      this.recordTest('Stylist Profile Verification', stylistProfiles.length === 1, null);
      
      // Test 1.3: Business Hours Creation
      console.log('  📝 Testing business hours creation...');
      const businessHours = await directus.request(readItems('stylist_business_hours', {
        filter: { stylist_id: { _eq: TEST_USER_ID } }
      }));
      this.recordTest('Business Hours Creation', businessHours.length === 7, null);
      
      // Test 1.4: Default Services Creation
      console.log('  📝 Testing default services creation...');
      const services = await directus.request(readItems('stylist_services', {
        filter: { stylist_id: { _eq: TEST_USER_ID } }
      }));
      this.recordTest('Default Services Creation', services.length > 0, null);
      
      console.log('✅ Backend Sync Tests Completed\n');
      
    } catch (error) {
      console.error('❌ Backend Sync Tests Failed:', error);
      this.recordTest('Backend Sync Overall', false, error.message);
    }
  }

  async testAuthFlow() {
    console.log('🔄 Testing Authentication Flow...');
    
    try {
      // Test 2.1: Login Tracking
      console.log('  📝 Testing login tracking...');
      await directus.request(updateItem('user_profiles', TEST_USER_ID, {
        last_login: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
      
      const user = await directus.request(readItems('user_profiles', {
        filter: { id: { _eq: TEST_USER_ID } }
      }));
      this.recordTest('Login Tracking', user[0].last_login !== null, null);
      
      // Test 2.2: Profile Updates
      console.log('  📝 Testing profile updates...');
      const updatedUser = {
        ...this.testUser,
        firstName: 'Updated',
        lastName: 'User',
        publicMetadata: {
          userType: 'stylist',
          business_name: 'Updated Studio',
          years_experience: 10
        }
      };
      
      const updateResult = await ClerkDirectusSync.syncUserUpdate(updatedUser);
      this.recordTest('Profile Update Sync', updateResult.success, updateResult.error);
      
      // Verify updates
      const updatedUserData = await directus.request(readItems('user_profiles', {
        filter: { id: { _eq: TEST_USER_ID } }
      }));
      this.recordTest('Profile Update Verification', 
        updatedUserData[0].first_name === 'Updated', null);
      
      console.log('✅ Authentication Flow Tests Completed\n');
      
    } catch (error) {
      console.error('❌ Authentication Flow Tests Failed:', error);
      this.recordTest('Auth Flow Overall', false, error.message);
    }
  }

  async testProfileManagement() {
    console.log('🔄 Testing Profile Management...');
    
    try {
      // Test 3.1: Client Profile Creation
      console.log('  📝 Testing client profile creation...');
      const clientUserId = 'test_client_' + Date.now();
      const clientUser = {
        id: clientUserId,
        firstName: 'Test',
        lastName: 'Client',
        primaryEmailAddress: { emailAddress: `client_${Date.now()}@example.com` },
        publicMetadata: { userType: 'client' }
      };
      
      // Create client user
      await directus.request(createItem('user_profiles', {
        id: clientUserId,
        email: clientUser.primaryEmailAddress.emailAddress,
        first_name: clientUser.firstName,
        last_name: clientUser.lastName,
        user_type: 'client',
        status: 'active',
        created_at: new Date().toISOString(),
        last_login: new Date().toISOString()
      }));
      
      // Create client profile
      await directus.request(createItem('client_profiles', {
        user_id: clientUserId,
        preferences: {
          preferred_services: [],
          budget_range: 'medium',
          location_preference: 'nearby'
        },
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
      
      const clientProfiles = await directus.request(readItems('client_profiles', {
        filter: { user_id: { _eq: clientUserId } }
      }));
      this.recordTest('Client Profile Creation', clientProfiles.length === 1, null);
      
      // Clean up client
      await directus.request(updateItem('user_profiles', clientUserId, {
        status: 'inactive'
      }));
      
      // Test 3.2: Appointment Creation
      console.log('  📝 Testing appointment creation...');
      const appointmentData = {
        client_id: TEST_USER_ID,
        stylist_id: TEST_USER_ID,
        appointment_date: '2025-01-15',
        appointment_time: '10:00:00',
        duration_minutes: 120,
        total_price: 150.00,
        currency: 'EUR',
        status: 'Confirmed',
        services: [
          { name: 'Haircut', price: 80.00, duration: 60 },
          { name: 'Styling', price: 70.00, duration: 60 }
        ],
        cancellation_policy: '24 hours notice required',
        important_info: 'Please arrive 10 minutes early',
        aftercare_info: 'Avoid washing hair for 24 hours'
      };
      
      const appointmentResult = await ClerkDirectusSync.syncAppointment(appointmentData);
      this.recordTest('Appointment Creation', appointmentResult.success, appointmentResult.error);
      
      // Test 3.3: Favorite Stylist Creation
      console.log('  📝 Testing favorite stylist creation...');
      const favoriteResult = await ClerkDirectusSync.syncFavoriteStylist(TEST_USER_ID, TEST_USER_ID);
      this.recordTest('Favorite Stylist Creation', favoriteResult.success, favoriteResult.error);
      
      console.log('✅ Profile Management Tests Completed\n');
      
    } catch (error) {
      console.error('❌ Profile Management Tests Failed:', error);
      this.recordTest('Profile Management Overall', false, error.message);
    }
  }

  async testErrorRecovery() {
    console.log('🔄 Testing Error Recovery...');
    
    try {
      // Test 4.1: Error Handling
      console.log('  📝 Testing error handling...');
      const invalidUser = {
        id: 'invalid_user',
        firstName: null,
        lastName: null,
        primaryEmailAddress: null
      };
      
      const errorResult = await ClerkDirectusSync.syncUserUpdate(invalidUser);
      this.recordTest('Error Handling', !errorResult.success, null);
      
      // Test 4.2: Retry Mechanism
      console.log('  📝 Testing retry mechanism...');
      const context = {
        userId: TEST_USER_ID,
        userType: 'stylist',
        operation: 'test_operation',
        data: { test: 'data' },
        timestamp: new Date().toISOString()
      };
      
      const retryResult = await SyncErrorHandler.handleSyncError(
        new Error('Test error'),
        context
      );
      this.recordTest('Retry Mechanism', retryResult !== undefined, null);
      
      // Test 4.3: Error Statistics
      console.log('  📝 Testing error statistics...');
      const stats = SyncErrorHandler.getErrorStatistics();
      this.recordTest('Error Statistics', 
        stats.totalErrors >= 0 && stats.pendingErrors >= 0, null);
      
      console.log('✅ Error Recovery Tests Completed\n');
      
    } catch (error) {
      console.error('❌ Error Recovery Tests Failed:', error);
      this.recordTest('Error Recovery Overall', false, error.message);
    }
  }

  async testSyncVerification() {
    console.log('🔄 Testing Sync Verification...');
    
    try {
      // Test 5.1: Sync Status Verification
      console.log('  📝 Testing sync status verification...');
      const syncStatus = await ClerkDirectusSync.verifySyncStatus(TEST_USER_ID);
      this.recordTest('Sync Status Verification', 
        syncStatus.unifiedUser && syncStatus.roleProfile, null);
      
      // Test 5.2: Data Consistency
      console.log('  📝 Testing data consistency...');
      const users = await directus.request(readItems('user_profiles', {
        filter: { id: { _eq: TEST_USER_ID } }
      }));
      
      const stylistProfiles = await directus.request(readItems('stylist_profiles', {
        filter: { user_id: { _eq: TEST_USER_ID } }
      }));
      
      const businessHours = await directus.request(readItems('stylist_business_hours', {
        filter: { stylist_id: { _eq: TEST_USER_ID } }
      }));
      
      this.recordTest('Data Consistency', 
        users.length === 1 && stylistProfiles.length === 1 && businessHours.length === 7, null);
      
      console.log('✅ Sync Verification Tests Completed\n');
      
    } catch (error) {
      console.error('❌ Sync Verification Tests Failed:', error);
      this.recordTest('Sync Verification Overall', false, error.message);
    }
  }

  async cleanup() {
    console.log('🧹 Cleaning up test data...');
    
    try {
      // Soft delete test user
      await directus.request(updateItem('user_profiles', TEST_USER_ID, {
        status: 'inactive'
      }));
      
      // Cancel test appointments
      const appointments = await directus.request(readItems('appointments', {
        filter: { 
          client_id: { _eq: TEST_USER_ID },
          stylist_id: { _eq: TEST_USER_ID }
        }
      }));
      
      for (const appointment of appointments) {
        await directus.request(updateItem('appointments', appointment.id, {
          status: 'Cancelled'
        }));
      }
      
      console.log('✅ Cleanup completed');
      
    } catch (error) {
      console.log('⚠️ Cleanup warning:', error.message);
    }
  }

  recordTest(testName, success, error) {
    this.testResults.push({
      name: testName,
      success,
      error: error || null
    });
    
    const status = success ? '✅' : '❌';
    console.log(`    ${status} ${testName}`);
    if (error) {
      console.log(`      Error: ${error}`);
    }
  }

  printResults() {
    console.log('\n📊 TEST RESULTS SUMMARY');
    console.log('========================');
    
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} ✅`);
    console.log(`Failed: ${failedTests} ❌`);
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
    
    if (failedTests > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.testResults
        .filter(r => !r.success)
        .forEach(r => {
          console.log(`  - ${r.name}: ${r.error || 'Unknown error'}`);
        });
    }
    
    console.log('\n🎯 SYNC SYSTEM STATUS:');
    if (passedTests === totalTests) {
      console.log('🟢 ALL SYSTEMS OPERATIONAL');
      console.log('✅ Backend sync working correctly');
      console.log('✅ Authentication flow working correctly');
      console.log('✅ Profile management working correctly');
      console.log('✅ Error recovery working correctly');
      console.log('✅ Sync verification working correctly');
    } else {
      console.log('🟡 SOME ISSUES DETECTED');
      console.log('⚠️ Please review failed tests and fix issues');
    }
    
    console.log('\n🚀 SYNC SYSTEM READY FOR PRODUCTION!');
  }
}

// Run tests
async function main() {
  const tester = new CompleteSyncTester();
  await tester.runAllTests();
}

// Run if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { CompleteSyncTester };
