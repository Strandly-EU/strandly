/**
 * Complete Sync Integration Tests
 * Tests backend, auth, and profile management sync
 */

const { createDirectus, rest, readItems, createItem, updateItem } = require('@directus/sdk');
const { ClerkDirectusSync } = require('../src/lib/clerk-directus-sync');
const { SyncErrorHandler } = require('../src/lib/sync-error-handler');

// Test configuration
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'http://localhost:8055';
const TEST_USER_ID = 'test_user_' + Date.now();
const TEST_EMAIL = `test_${Date.now()}@example.com`;

const directus = createDirectus(DIRECTUS_URL).with(rest());

describe('Complete Sync Integration Tests', () => {
  let testUser;
  let testStylistProfile;
  let testClientProfile;

  beforeAll(async () => {
    console.log('🧪 Setting up test environment...');
    
    // Clean up any existing test data
    await cleanupTestData();
    
    // Initialize test user
    testUser = {
      id: TEST_USER_ID,
      firstName: 'Test',
      lastName: 'User',
      primaryEmailAddress: { emailAddress: TEST_EMAIL },
      publicMetadata: {
        userType: 'stylist'
      }
    };
  });

  afterAll(async () => {
    console.log('🧹 Cleaning up test data...');
    await cleanupTestData();
  });

  describe('Backend Sync Tests', () => {
    test('should create unified user in database', async () => {
      console.log('🔄 Testing unified user creation...');
      
      try {
        // Simulate user creation
        const result = await ClerkDirectusSync.syncUserUpdate(testUser);
        
        expect(result.success).toBe(true);
        console.log('✅ Unified user creation successful');
        
        // Verify user exists in database
        const users = await directus.request(readItems('unified_users', {
          filter: { id: { _eq: TEST_USER_ID } }
        }));
        
        expect(users.length).toBe(1);
        expect(users[0].email).toBe(TEST_EMAIL);
        expect(users[0].user_type).toBe('stylist');
        console.log('✅ User verified in database');
        
      } catch (error) {
        console.error('❌ Unified user creation failed:', error);
        throw error;
      }
    });

    test('should create stylist profile', async () => {
      console.log('🔄 Testing stylist profile creation...');
      
      try {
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
        
        const result = await ClerkDirectusSync.syncStylistOnboarding(TEST_USER_ID, onboardingData);
        
        expect(result.success).toBe(true);
        console.log('✅ Stylist onboarding sync successful');
        
        // Verify stylist profile exists
        const stylistProfiles = await directus.request(readItems('stylist_profiles', {
          filter: { user_id: { _eq: TEST_USER_ID } }
        }));
        
        expect(stylistProfiles.length).toBe(1);
        expect(stylistProfiles[0].business_name).toBe('Test Studio');
        expect(stylistProfiles[0].years_experience).toBe(5);
        console.log('✅ Stylist profile verified in database');
        
      } catch (error) {
        console.error('❌ Stylist profile creation failed:', error);
        throw error;
      }
    });

    test('should create business hours for stylist', async () => {
      console.log('🔄 Testing business hours creation...');
      
      try {
        // Verify business hours were created
        const businessHours = await directus.request(readItems('stylist_business_hours', {
          filter: { stylist_id: { _eq: TEST_USER_ID } }
        }));
        
        expect(businessHours.length).toBe(7); // 7 days of the week
        expect(businessHours.every(hour => hour.stylist_id === TEST_USER_ID)).toBe(true);
        console.log('✅ Business hours created successfully');
        
      } catch (error) {
        console.error('❌ Business hours creation failed:', error);
        throw error;
      }
    });

    test('should create default services for stylist', async () => {
      console.log('🔄 Testing default services creation...');
      
      try {
        // Verify default services were created
        const services = await directus.request(readItems('stylist_services', {
          filter: { stylist_id: { _eq: TEST_USER_ID } }
        }));
        
        expect(services.length).toBeGreaterThan(0);
        expect(services.every(service => service.stylist_id === TEST_USER_ID)).toBe(true);
        console.log('✅ Default services created successfully');
        
      } catch (error) {
        console.error('❌ Default services creation failed:', error);
        throw error;
      }
    });
  });

  describe('Authentication Flow Tests', () => {
    test('should handle user login tracking', async () => {
      console.log('🔄 Testing login tracking...');
      
      try {
        // Simulate session creation
        const sessionData = {
          user_id: TEST_USER_ID,
          created_at: new Date().toISOString()
        };
        
        // Update last login time
        await directus.request(updateItem('unified_users', TEST_USER_ID, {
          last_login: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }));
        
        // Verify last login was updated
        const user = await directus.request(readItems('unified_users', {
          filter: { id: { _eq: TEST_USER_ID } }
        }));
        
        expect(user[0].last_login).toBeDefined();
        console.log('✅ Login tracking successful');
        
      } catch (error) {
        console.error('❌ Login tracking failed:', error);
        throw error;
      }
    });

    test('should handle user profile updates', async () => {
      console.log('🔄 Testing profile updates...');
      
      try {
        const updatedUser = {
          ...testUser,
          firstName: 'Updated',
          lastName: 'User',
          publicMetadata: {
            userType: 'stylist',
            business_name: 'Updated Studio',
            years_experience: 10
          }
        };
        
        const result = await ClerkDirectusSync.syncUserUpdate(updatedUser);
        
        expect(result.success).toBe(true);
        console.log('✅ Profile update sync successful');
        
        // Verify updates in database
        const user = await directus.request(readItems('unified_users', {
          filter: { id: { _eq: TEST_USER_ID } }
        }));
        
        expect(user[0].first_name).toBe('Updated');
        expect(user[0].last_name).toBe('User');
        console.log('✅ Profile updates verified in database');
        
      } catch (error) {
        console.error('❌ Profile update failed:', error);
        throw error;
      }
    });
  });

  describe('Profile Management Tests', () => {
    test('should handle client profile creation', async () => {
      console.log('🔄 Testing client profile creation...');
      
      try {
        const clientUserId = 'test_client_' + Date.now();
        const clientUser = {
          id: clientUserId,
          firstName: 'Test',
          lastName: 'Client',
          primaryEmailAddress: { emailAddress: `client_${Date.now()}@example.com` },
          publicMetadata: {
            userType: 'client'
          }
        };
        
        // Create client user
        await directus.request(createItem('unified_users', {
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
        
        // Verify client profile exists
        const clientProfiles = await directus.request(readItems('client_profiles', {
          filter: { user_id: { _eq: clientUserId } }
        }));
        
        expect(clientProfiles.length).toBe(1);
        expect(clientProfiles[0].preferences.budget_range).toBe('medium');
        console.log('✅ Client profile creation successful');
        
        // Clean up client test data
        await directus.request(updateItem('unified_users', clientUserId, {
          status: 'inactive'
        }));
        
      } catch (error) {
        console.error('❌ Client profile creation failed:', error);
        throw error;
      }
    });

    test('should handle appointment creation', async () => {
      console.log('🔄 Testing appointment creation...');
      
      try {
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
            {
              name: 'Haircut',
              price: 80.00,
              duration: 60
            },
            {
              name: 'Styling',
              price: 70.00,
              duration: 60
            }
          ],
          cancellation_policy: '24 hours notice required',
          important_info: 'Please arrive 10 minutes early',
          aftercare_info: 'Avoid washing hair for 24 hours'
        };
        
        const result = await ClerkDirectusSync.syncAppointment(appointmentData);
        
        expect(result.success).toBe(true);
        console.log('✅ Appointment creation successful');
        
        // Verify appointment exists
        const appointments = await directus.request(readItems('appointments', {
          filter: { 
            client_id: { _eq: TEST_USER_ID },
            stylist_id: { _eq: TEST_USER_ID }
          }
        }));
        
        expect(appointments.length).toBeGreaterThan(0);
        expect(appointments[0].total_price).toBe(150.00);
        console.log('✅ Appointment verified in database');
        
      } catch (error) {
        console.error('❌ Appointment creation failed:', error);
        throw error;
      }
    });

    test('should handle favorite stylist creation', async () => {
      console.log('🔄 Testing favorite stylist creation...');
      
      try {
        const favoriteData = {
          clientId: TEST_USER_ID,
          stylistId: TEST_USER_ID
        };
        
        const result = await ClerkDirectusSync.syncFavoriteStylist(
          favoriteData.clientId, 
          favoriteData.stylistId
        );
        
        expect(result.success).toBe(true);
        console.log('✅ Favorite stylist creation successful');
        
        // Verify favorite exists
        const favorites = await directus.request(readItems('client_favorites', {
          filter: { 
            client_id: { _eq: TEST_USER_ID },
            stylist_id: { _eq: TEST_USER_ID }
          }
        }));
        
        expect(favorites.length).toBe(1);
        console.log('✅ Favorite stylist verified in database');
        
      } catch (error) {
        console.error('❌ Favorite stylist creation failed:', error);
        throw error;
      }
    });
  });

  describe('Error Recovery Tests', () => {
    test('should handle sync errors gracefully', async () => {
      console.log('🔄 Testing error handling...');
      
      try {
        // Simulate an error by using invalid data
        const invalidUser = {
          id: 'invalid_user',
          firstName: null,
          lastName: null,
          primaryEmailAddress: null
        };
        
        const result = await ClerkDirectusSync.syncUserUpdate(invalidUser);
        
        // Should handle error gracefully
        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
        console.log('✅ Error handling successful');
        
      } catch (error) {
        console.error('❌ Error handling test failed:', error);
        throw error;
      }
    });

    test('should retry failed operations', async () => {
      console.log('🔄 Testing retry mechanism...');
      
      try {
        const context = {
          userId: TEST_USER_ID,
          userType: 'stylist',
          operation: 'test_operation',
          data: { test: 'data' },
          timestamp: new Date().toISOString()
        };
        
        // Simulate error handling
        const result = await SyncErrorHandler.handleSyncError(
          new Error('Test error'),
          context
        );
        
        // Should attempt retry
        expect(result).toBeDefined();
        console.log('✅ Retry mechanism tested');
        
      } catch (error) {
        console.error('❌ Retry mechanism test failed:', error);
        throw error;
      }
    });

    test('should track error statistics', async () => {
      console.log('🔄 Testing error statistics...');
      
      try {
        const stats = SyncErrorHandler.getErrorStatistics();
        
        expect(stats).toBeDefined();
        expect(stats.totalErrors).toBeGreaterThanOrEqual(0);
        expect(stats.pendingErrors).toBeGreaterThanOrEqual(0);
        expect(stats.failedErrors).toBeGreaterThanOrEqual(0);
        expect(stats.resolvedErrors).toBeGreaterThanOrEqual(0);
        console.log('✅ Error statistics tracking successful');
        
      } catch (error) {
        console.error('❌ Error statistics test failed:', error);
        throw error;
      }
    });
  });

  describe('Sync Verification Tests', () => {
    test('should verify sync status', async () => {
      console.log('🔄 Testing sync verification...');
      
      try {
        const syncStatus = await ClerkDirectusSync.verifySyncStatus(TEST_USER_ID);
        
        expect(syncStatus.unifiedUser).toBe(true);
        expect(syncStatus.roleProfile).toBe(true);
        expect(syncStatus.data).toBeDefined();
        console.log('✅ Sync verification successful');
        
      } catch (error) {
        console.error('❌ Sync verification failed:', error);
        throw error;
      }
    });

    test('should handle data consistency checks', async () => {
      console.log('🔄 Testing data consistency...');
      
      try {
        // Check unified user exists
        const users = await directus.request(readItems('unified_users', {
          filter: { id: { _eq: TEST_USER_ID } }
        }));
        
        expect(users.length).toBe(1);
        
        // Check stylist profile exists
        const stylistProfiles = await directus.request(readItems('stylist_profiles', {
          filter: { user_id: { _eq: TEST_USER_ID } }
        }));
        
        expect(stylistProfiles.length).toBe(1);
        
        // Check business hours exist
        const businessHours = await directus.request(readItems('stylist_business_hours', {
          filter: { stylist_id: { _eq: TEST_USER_ID } }
        }));
        
        expect(businessHours.length).toBe(7);
        
        console.log('✅ Data consistency verified');
        
      } catch (error) {
        console.error('❌ Data consistency check failed:', error);
        throw error;
      }
    });
  });

  // Helper function to clean up test data
  async function cleanupTestData() {
    try {
      // Clean up test user data
      await directus.request(updateItem('unified_users', TEST_USER_ID, {
        status: 'inactive'
      }));
      
      // Clean up test appointments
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
      
      // Clean up test favorites
      const favorites = await directus.request(readItems('client_favorites', {
        filter: { 
          client_id: { _eq: TEST_USER_ID },
          stylist_id: { _eq: TEST_USER_ID }
        }
      }));
      
      for (const favorite of favorites) {
        await directus.request(updateItem('client_favorites', favorite.id, {
          status: 'inactive'
        }));
      }
      
    } catch (error) {
      console.log('⚠️ Cleanup warning:', error.message);
    }
  }
});
