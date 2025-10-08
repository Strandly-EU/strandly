import { simpleDirectusApi } from './simple-directus-api';

export interface SimpleStylistOnboardingData {
  first_name: string;
  last_name: string;
  phone_number: string;
  location: string;
  user_type: 'stylist';
  location_details?: {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
  } | null;
  experience: string;
  head_line: string;
  specialties: string[];
  bio: string;
  avatar?: File | null;
  cover_image?: File | null;
  portfolio?: File[];
}

export class SimpleSignupService {
  /**
   * Create a new stylist user and profile with retry logic
   */
  static async createStylistUser(
    clerkUser: any,
    onboardingData: SimpleStylistOnboardingData
  ): Promise<{ success: boolean; error?: string; retryable?: boolean }> {
    return await this.createStylistUserWithRetry(clerkUser, onboardingData, 3);
  }

  /**
   * Create a new stylist user and profile with retry logic
   */
  static async createStylistUserWithRetry(
    clerkUser: any,
    onboardingData: SimpleStylistOnboardingData,
    maxRetries: number = 3
  ): Promise<{ success: boolean; error?: string; retryable?: boolean }> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 Creating stylist user and profile... (Attempt ${attempt}/${maxRetries})`);
        
        // 1. Create Unified User
        const unifiedUser = await simpleDirectusApi.createUserProfile({
          id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress,
          first_name: onboardingData.first_name,
          last_name: onboardingData.last_name,
          phone_number: onboardingData.phone_number,
          user_type: 'stylist',
          status: 'active',
          bio: onboardingData.bio,
        });

        if (!unifiedUser) {
          throw new Error('Failed to create user profile in Directus.');
        }

        // 2. Create Stylist Profile
        const stylistProfile = await simpleDirectusApi.createStylistProfile({
          clerk_user_id: unifiedUser.id,
          business_name: `${onboardingData.first_name} ${onboardingData.last_name}`,
          stylist_name: `${onboardingData.first_name} ${onboardingData.last_name}`,
          business_address: onboardingData.location_details?.address || onboardingData.location,
          business_phone: onboardingData.phone_number,
          ratings: 5,
          badges: onboardingData.specialties,
          bio: onboardingData.bio,
          head_line: onboardingData.head_line,
          is_featured: false,
          is_verified: false,
          is_top_rated: false,
          status: 'active',
        });

        if (!stylistProfile) {
          throw new Error('Failed to create stylist profile.');
        }

        console.log('✅ Stylist user and profile created successfully.');
        return { success: true };
        
      } catch (error: any) {
        console.error(`❌ Stylist creation failed (Attempt ${attempt}/${maxRetries}):`, error);
        
        const isRetryable = this.isRetryableError(error.message);
        
        if (attempt < maxRetries && isRetryable) {
          console.log(`⏳ Retry ${attempt}/${maxRetries} in ${2 * attempt} seconds...`);
          await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
          continue;
        }
        
        // Queue for later retry if retryable
        if (isRetryable) {
          this.queueFailedSignup(clerkUser, onboardingData);
        }
        
        return { 
          success: false, 
          error: error.message,
          retryable: isRetryable
        };
      }
    }
    
    return { success: false, error: 'Max retries exceeded', retryable: true };
  }

  /**
   * Check if an error is retryable
   */
  private static isRetryableError(error: string): boolean {
    return error.includes('503') || 
           error.includes('502') || 
           error.includes('504') ||
           error.includes('Under pressure') ||
           error.includes('Service unavailable') ||
           error.includes('timeout') ||
           error.includes('network');
  }

  /**
   * Queue failed signup for later retry
   */
  private static queueFailedSignup(clerkUser: any, onboardingData: SimpleStylistOnboardingData) {
    try {
      const failedSignups = JSON.parse(localStorage.getItem('failedSignups') || '[]');
      failedSignups.push({
        clerkUser,
        onboardingData,
        timestamp: Date.now(),
        retryCount: 0
      });
      localStorage.setItem('failedSignups', JSON.stringify(failedSignups));
      console.log('📝 Queued failed signup for later retry');
    } catch (error) {
      console.error('❌ Failed to queue signup:', error);
    }
  }

  /**
   * Retry queued failed signups
   */
  static async retryFailedSignups(): Promise<void> {
    try {
      const failedSignups = JSON.parse(localStorage.getItem('failedSignups') || '[]');
      console.log(`🔄 Retrying ${failedSignups.length} failed signups...`);
      
      for (let i = failedSignups.length - 1; i >= 0; i--) {
        const signup = failedSignups[i];
        try {
          const result = await this.createStylistUserWithRetry(
            signup.clerkUser, 
            signup.onboardingData,
            1 // Single retry for queued items
          );
          
          if (result.success) {
            // Remove from queue
            failedSignups.splice(i, 1);
            console.log('✅ Retry successful, removed from queue');
          } else {
            signup.retryCount++;
            if (signup.retryCount >= 5) {
              // Remove after 5 failed retries
              failedSignups.splice(i, 1);
              console.log('❌ Max retries exceeded, removed from queue');
            }
          }
        } catch (error) {
          console.error('❌ Retry failed:', error);
          signup.retryCount++;
        }
      }
      
      localStorage.setItem('failedSignups', JSON.stringify(failedSignups));
    } catch (error) {
      console.error('❌ Failed to retry signups:', error);
    }
  }

  /**
   * Create a new client user and profile
   */
  static async createClientUser(
    clerkUser: any,
    clientData: {
      first_name: string;
      last_name: string;
      phone_number:string;
      hair_type?: string;
      hair_concerns?: string;
      favorite_styles?: string;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      console.log('🔄 Creating client user and profile...');
      
      // 1. Create Unified User
      const unifiedUser = await simpleDirectusApi.createUserProfile({
        id: clerkUser.id,
        email: clerkUser.primaryEmailAddress?.emailAddress,
        first_name: clientData.first_name,
        last_name: clientData.last_name,
        phone_number: clientData.phone_number,
        user_type: 'client',
        status: 'active',
      });

      if (!unifiedUser) {
        throw new Error('Failed to create user profile in Directus.');
      }

      // 2. Create Client Profile
      const clientProfile = await simpleDirectusApi.createClientProfile({
        clerk_user_id: unifiedUser.id,
        preferences: {
          hair_type: clientData.hair_type,
          hair_concerns: clientData.hair_concerns,
          favorite_styles: clientData.favorite_styles,
        },
      });

      if (!clientProfile) {
        throw new Error('Failed to create client profile.');
      }

      console.log('✅ Client user and profile created successfully.');
      return { success: true };
      
    } catch (error: any) {
      console.error('❌ Client creation failed:', error);
      return { success: false, error: error.message };
    }
  }
}