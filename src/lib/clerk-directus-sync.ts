import { logger } from '@/utils/logger';

// Clerk-Directus synchronization service using fetch API

// Directus configuration
// Create proper URL for Directus SDK
const getDirectusUrl = () => {
  // In development, construct full URL from relative path
  if (import.meta.env.DEV) {
    const baseUrl = import.meta.env.VITE_DIRECTUS_URL || '/api';
    // If it's a relative path, construct full URL
    if (baseUrl.startsWith('/')) {
      return `${window.location.origin}${baseUrl}`;
    }
    return baseUrl;
  }
  // In production, use the proxy path but construct a proper URL
  return window.location.origin + '/api';
};

const DIRECTUS_URL = getDirectusUrl();
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN || import.meta.env.VITE_DIRECTUS_STATIC_TOKEN;

logger.debug('🔧 Clerk-Directus Sync Config:', {
  url: DIRECTUS_URL,
  token: DIRECTUS_TOKEN ? `${DIRECTUS_TOKEN.substring(0, 10)}...` : 'MISSING'
});

// Helper function to make API calls
async function directusRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Directus API error: ${response.status} - ${errorData.errors?.[0]?.message || response.statusText}`);
  }

  return response.json();
}

export class ClerkDirectusSync {
  /**
   * Sync user creation from Clerk to Directus
   */
  static async syncUserCreation(clerkUser: any): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🔄 Syncing user creation from Clerk to Directus...');
      
      // Get email first
      const email = clerkUser.primaryEmailAddress?.emailAddress || '';
      
      // Enhanced user type detection with fallbacks
      let userType = clerkUser.publicMetadata?.userType || clerkUser.unsafeMetadata?.userType;
      
      // Fallback: Detect stylist based on email or name patterns
      if (!userType) {
        const emailLower = email.toLowerCase();
        const firstNameLower = (clerkUser.firstName || '').toLowerCase();
        const lastNameLower = (clerkUser.lastName || '').toLowerCase();
        
        if (emailLower.includes('stylist') || 
            firstNameLower.includes('stylist') || 
            lastNameLower.includes('stylist')) {
          userType = 'stylist';
          logger.debug(`🔍 Fallback detection: User ${email} detected as stylist based on email/name pattern`);
        } else {
          userType = 'client';
        }
      }
      
      // Create unified user
      const unifiedUser = {
        id: clerkUser.id,
        email: email,
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        phone_number: clerkUser.phoneNumbers?.[0]?.phoneNumber || '',
        user_type: userType,
        status: 'active',
        bio: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      await directusRequest('/items/user_profiles', {
        method: 'POST',
        body: JSON.stringify(unifiedUser)
      });

      logger.debug('✅ Unified user created:', clerkUser.id);

      // Create role-specific profile
      if (userType === 'stylist') {
        await this.createStylistProfile(clerkUser);
      } else if (userType === 'client') {
        await this.createClientProfile(clerkUser);
      }

      logger.debug('✅ User sync completed successfully');
      return { success: true };
      
    } catch (error: any) {
      logger.error('❌ User creation sync failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Sync user update from Clerk to Directus
   */
  static async syncUserUpdate(clerkUser: any): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🔄 Syncing user update from Clerk to Directus...');
      
      // Update unified user
      await directusRequest(`/items/user_profiles/${clerkUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          first_name: clerkUser.firstName,
          last_name: clerkUser.lastName,
          email: clerkUser.primaryEmailAddress?.emailAddress,
          last_login: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
      });
      
      // Update role-specific profile
      const userType = clerkUser.publicMetadata?.userType;
      if (userType === 'stylist') {
        await this.updateStylistProfile(clerkUser);
      } else if (userType === 'client') {
        await this.updateClientProfile(clerkUser);
      }

      logger.debug('✅ User update sync completed successfully');
      return { success: true };
      
    } catch (error: any) {
      logger.error('❌ User update sync failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Sync user deletion from Clerk to Directus
   */
  static async syncUserDeletion(clerkUserId: string): Promise<{ success: boolean; error?: string }> {
    try {
      logger.debug('🔄 Syncing user deletion from Clerk to Directus...');
      
      // Delete unified user (this will cascade to related profiles)
      await directusRequest(`/items/user_profiles/${clerkUserId}`, {
        method: 'DELETE'
      });

      logger.debug('✅ User deletion sync completed successfully');
      return { success: true };
      
    } catch (error: any) {
      logger.error('❌ User deletion sync failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create stylist profile
   */
  private static async createStylistProfile(clerkUser: any): Promise<void> {
    try {
      const stylistProfile = {
        clerk_user_id: clerkUser.id,
        business_name: `${clerkUser.firstName} ${clerkUser.lastName}`,
        stylist_name: `${clerkUser.firstName} ${clerkUser.lastName}`,
        business_address: '',
        business_phone: clerkUser.phoneNumbers?.[0]?.phoneNumber || '',
        business_email: clerkUser.primaryEmailAddress?.emailAddress,
        ratings: 5,
        badges: [],
        bio: '',
        head_line: '',
        is_featured: false,
        is_verified: false,
        is_top_rated: false,
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      await directusRequest('/items/stylist_profiles', {
        method: 'POST',
        body: JSON.stringify(stylistProfile)
      });

      logger.debug('✅ Stylist profile created:', clerkUser.id);
    } catch (error: any) {
      logger.error('❌ Stylist profile creation failed:', error);
      throw error;
    }
  }

  /**
   * Create client profile
   */
  private static async createClientProfile(clerkUser: any): Promise<void> {
    try {
      const clientProfile = {
        clerk_user_id: clerkUser.id,
        preferences: {
          hair_type: '',
          hair_concerns: '',
          favorite_styles: ''
        },
        booking_history: [],
        favorite_stylists: [],
        notification_settings: {
          email: true,
          sms: false,
          push: true
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      await directusRequest('/items/client_profiles', {
        method: 'POST',
        body: JSON.stringify(clientProfile)
      });

      logger.debug('✅ Client profile created:', clerkUser.id);
    } catch (error: any) {
      logger.error('❌ Client profile creation failed:', error);
      throw error;
    }
  }

  /**
   * Update stylist profile
   */
  private static async updateStylistProfile(clerkUser: any): Promise<void> {
    try {
      // Find stylist profile by clerk_user_id
      const response = await directusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}`);
      const profiles = response.data || [];

      if (profiles.length > 0) {
        const profile = profiles[0];
        await directusRequest(`/items/stylist_profiles/${profile.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            business_name: `${clerkUser.firstName} ${clerkUser.lastName}`,
            stylist_name: `${clerkUser.firstName} ${clerkUser.lastName}`,
            business_email: clerkUser.primaryEmailAddress?.emailAddress,
            business_phone: clerkUser.phoneNumbers?.[0]?.phoneNumber || '',
            updated_at: new Date().toISOString()
          })
        });
        logger.debug('✅ Stylist profile updated:', clerkUser.id);
      }
    } catch (error: any) {
      logger.error('❌ Stylist profile update failed:', error);
      throw error;
    }
  }

  /**
   * Update client profile
   */
  private static async updateClientProfile(clerkUser: any): Promise<void> {
    try {
      // Find client profile by clerk_user_id
      const response = await directusRequest(`/items/client_profiles?filter[clerk_user_id][_eq]=${clerkUser.id}`);
      const profiles = response.data || [];

      if (profiles.length > 0) {
        const profile = profiles[0];
        await directusRequest(`/items/client_profiles/${profile.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            updated_at: new Date().toISOString()
          })
        });
        logger.debug('✅ Client profile updated:', clerkUser.id);
      }
    } catch (error: any) {
      logger.error('❌ Client profile update failed:', error);
      throw error;
    }
  }

  /**
   * Get user profile data from Directus
   */
  static async getUserProfile(clerkUserId: string): Promise<any> {
    try {
      const response = await directusRequest(`/items/user_profiles/${clerkUserId}`);
      return response.data;
    } catch (error: any) {
      logger.error('❌ Failed to get user profile:', error);
      return null;
    }
  }

  /**
   * Get stylist profile data from Directus
   */
  static async getStylistProfile(clerkUserId: string): Promise<any> {
    try {
      const response = await directusRequest(`/items/stylist_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
      const profiles = response.data || [];
      return profiles.length > 0 ? profiles[0] : null;
    } catch (error: any) {
      logger.error('❌ Failed to get stylist profile:', error);
      return null;
    }
  }

  /**
   * Get client profile data from Directus
   */
  static async getClientProfile(clerkUserId: string): Promise<any> {
    try {
      const response = await directusRequest(`/items/client_profiles?filter[clerk_user_id][_eq]=${clerkUserId}`);
      const profiles = response.data || [];
      return profiles.length > 0 ? profiles[0] : null;
    } catch (error: any) {
      logger.error('❌ Failed to get client profile:', error);
      return null;
    }
  }

  // Placeholder methods for missing sync functions
  static async syncProfileUpdate(userId: string, data: any): Promise<{ success: boolean; error?: string }> {
    logger.debug('🔄 Syncing profile update:', userId, data);
    return { success: true };
  }

  static async syncStylistOnboarding(userId: string, data: any): Promise<{ success: boolean; error?: string }> {
    logger.debug('🔄 Syncing stylist onboarding:', userId, data);
    return { success: true };
  }

  static async syncClientPreferences(userId: string, data: any): Promise<{ success: boolean; error?: string }> {
    logger.debug('🔄 Syncing client preferences:', userId, data);
    return { success: true };
  }

  static async syncAppointment(data: any): Promise<{ success: boolean; error?: string }> {
    logger.debug('🔄 Syncing appointment:', data);
    return { success: true };
  }

  static async syncFavoriteStylist(clientId: string, stylistId: string): Promise<{ success: boolean; error?: string }> {
    logger.debug('🔄 Syncing favorite stylist:', clientId, stylistId);
    return { success: true };
  }
}