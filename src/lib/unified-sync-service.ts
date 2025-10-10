import { createDirectus, rest, createItem, readItems, updateItem, deleteItem, staticToken } from '@directus/sdk';
import { SyncStatusMonitor } from './sync-status-monitor';
import { unifiedDirectusApi } from './unified-directus-api';

// Get environment variables
const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL;
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_TOKEN;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('❌ Missing required environment variables:', {
    DIRECTUS_URL: !!DIRECTUS_URL,
    DIRECTUS_TOKEN: !!DIRECTUS_TOKEN
  });
  throw new Error('Missing required environment variables');
}

// Use proxy in development to avoid CORS issues
const isDevelopment = import.meta.env.DEV;
const baseUrl = isDevelopment ? 'http://localhost:8085/api' : DIRECTUS_URL;

// Initialize Directus client with auth token
const directus = createDirectus(baseUrl)
  .with(rest())
  .with(staticToken(DIRECTUS_TOKEN));

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second base delay

// Helper function for retry logic
async function withRetry<T>(operation: () => Promise<T>, maxRetries = MAX_RETRIES): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      console.error(`❌ Attempt ${attempt}/${maxRetries} failed:`, error);
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Exponential backoff
      const delay = RETRY_DELAY * Math.pow(2, attempt - 1);
      console.log(`⏳ Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error('Max retries exceeded');
}

export interface UnifiedUserData {
  id: string; // Clerk user ID
  email: string;
  first_name: string;
  last_name: string;
  user_type: 'stylist' | 'client';
  status: 'active' | 'inactive' | 'suspended' | 'pending_sync';
  avatar?: string;
  is_verified?: boolean;
  created_at: string;
  last_login?: string;
  // Client-specific fields
  gender?: string;
  profile_picture_url?: string;
  favorite_stylists?: string[];
  appointment_history?: string[];
  product_orders?: string[];
  notification_preferences?: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  language_preference?: string;
  privacy_settings?: {
    profile_visibility: string;
    data_sharing: string;
  };
  metadata?: any;
}

export interface StylistProfileData {
  clerk_user_id: string;
  business_name: string;
  stylist_name: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  years_experience?: number;
  experience_description?: string;
  achievements?: string[];
  total_bookings?: number;
  is_top_rated?: boolean;
  is_featured?: boolean;
  is_verified?: boolean;
  status: 'active' | 'inactive' | 'pending';
  ratings?: number;
  badges?: string[];
  bio?: string;
  head_line?: string;
  created_at: string;
  updated_at: string;
}

export interface ClientProfileData {
  clerk_user_id: string;
  preferences?: {
    preferred_services?: string[];
    budget_range?: string;
    location_preference?: string;
    hair_type?: string;
    hair_concerns?: string[];
    favorite_styles?: string[];
  };
  booking_history?: string[];
  favorite_stylists?: string[];
  notification_settings?: {
    email: boolean;
    sms: boolean;
    push: boolean;
  };
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export class UnifiedSyncService {
  /**
   * Create a complete user profile with unified data model
   */
  static async createUser(
    clerkUser: any,
    userType: 'stylist' | 'client' = 'client'
  ): Promise<{ success: boolean; error?: string; userId?: string }> {
    try {
      console.log(`🔄 Creating unified user: ${clerkUser.emailAddresses[0]?.emailAddress}, type: ${userType}`);

      // Record sync attempt
      await SyncStatusMonitor.recordSyncAttempt(clerkUser.id, 'pending');

      // 1. Create unified user
      const { user, error } = await unifiedDirectusApi.createUserFromClerk(clerkUser);
      if (error) {
        throw new Error(error);
      }

      console.log(`✅ Unified user created: ${user.id}`);

      // 2. Create role-specific profile
      if (userType === 'stylist') {
        await withRetry(() => this.createStylistProfile(clerkUser.id, clerkUser));
      } else {
        await withRetry(() => this.createClientProfile(clerkUser.id, clerkUser));
      }

      console.log(`✅ Complete user profile created successfully`);
      
      // Record successful sync
      await SyncStatusMonitor.recordSyncAttempt(clerkUser.id, 'success');
      
      return { success: true, userId: clerkUser.id };

    } catch (error: any) {
      console.error('❌ User creation failed:', error);
      
      // Record failed sync
      await SyncStatusMonitor.recordSyncAttempt(clerkUser.id, 'failed', error.message);
      
      // Create fallback user for manual processing
      await this.createFallbackUser(clerkUser, userType, error);
      
      return { success: false, error: error.message };
    }
  }

  /**
   * Create stylist profile
   */
  static async createStylistProfile(userId: string, clerkUser: any): Promise<void> {
    const { profile, error } = await unifiedDirectusApi.createStylistProfile(userId, {
      first_name: clerkUser.firstName,
      last_name: clerkUser.lastName,
      email: clerkUser.emailAddresses[0]?.emailAddress,
      business_name: clerkUser.unsafeMetadata?.business_name,
      business_address: clerkUser.unsafeMetadata?.business_address,
      business_phone: clerkUser.unsafeMetadata?.business_phone,
      years_experience: clerkUser.unsafeMetadata?.years_experience,
      experience_description: clerkUser.unsafeMetadata?.experience_description,
      bio: clerkUser.unsafeMetadata?.bio,
      head_line: clerkUser.unsafeMetadata?.head_line
    });

    if (error) {
      throw new Error(error);
    }

    console.log(`✅ Stylist profile created for user: ${userId}`);
  }

  /**
   * Create client profile
   */
  private static async createClientProfile(userId: string, clerkUser: any): Promise<void> {
    const profileData: ClientProfileData = {
      clerk_user_id: userId,
      preferences: {
        preferred_services: [],
        budget_range: 'medium',
        location_preference: 'nearby',
        hair_type: clerkUser.unsafeMetadata?.hair_type || '',
        hair_concerns: clerkUser.unsafeMetadata?.hair_concerns || [],
        favorite_styles: clerkUser.unsafeMetadata?.favorite_styles || []
      },
      booking_history: [],
      favorite_stylists: [],
      notification_settings: {
        email: true,
        sms: false,
        push: true
      },
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    await directus.request(createItem('client_profiles', profileData));
    console.log(`✅ Client profile created for user: ${userId}`);
  }

  /**
   * Create fallback user for manual processing
   */
  private static async createFallbackUser(
    clerkUser: any, 
    userType: 'stylist' | 'client', 
    error: any
  ): Promise<void> {
    try {
      const fallbackData: UnifiedUserData = {
        id: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        user_type: userType,
        status: 'pending_sync',
        created_at: new Date().toISOString(),
        metadata: {
          sync_error: error.message,
          sync_failed_at: new Date().toISOString(),
          requires_manual_processing: true,
          original_error: error
        }
      };

      await directus.request(createItem('user_profiles', fallbackData));
      console.log(`⚠️ Fallback user created for manual processing: ${clerkUser.emailAddresses[0]?.emailAddress}`);
    } catch (fallbackError) {
      console.error('❌ Even fallback user creation failed:', fallbackError);
      console.error('🚨 CRITICAL: User sync completely failed for:', clerkUser.emailAddresses[0]?.emailAddress);
    }
  }

  /**
   * Update user profile
   */
  static async updateUser(
    userId: string, 
    updates: Partial<UnifiedUserData>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await withRetry(async () => {
        await directus.request(updateItem('user_profiles', userId, {
          ...updates,
          updated_at: new Date().toISOString()
        }));
      });

      console.log(`✅ User updated: ${userId}`);
      return { success: true };
    } catch (error: any) {
      console.error('❌ User update failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get user by Clerk ID
   */
  static async getUserByClerkId(clerkId: string): Promise<UnifiedUserData | null> {
    const { user, error } = await unifiedDirectusApi.getUserByClerkId(clerkId);
    if (error) {
      console.error('❌ Failed to get user by Clerk ID:', error);
      return null;
    }
    return user;
  }

  /**
   * Check if user exists
   */
  static async userExists(clerkId: string): Promise<boolean> {
    const user = await this.getUserByClerkId(clerkId);
    return user !== null;
  }
}