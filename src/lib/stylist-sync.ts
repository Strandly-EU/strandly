import { logger } from '@/utils/logger';

// Legacy stylist sync service - now using SimpleSignupService instead

// This file is kept for backward compatibility but should not be used
// Use SimpleSignupService from simple-signup-service.ts instead

export interface StylistOnboardingData {
  first_name: string;
  last_name: string;
  phone_number: string;
  avatar?: string;
  location: string;
  location_details?: any;
  experience: string;
  headline: string;
  specialties: string[];
  bio: string;
  cover_image?: File;
  portfolio?: File[];
}

export class StylistSyncService {
  /**
   * Complete stylist data synchronization between Clerk and Directus
   * @deprecated Use SimpleSignupService.createStylistUser instead
   */
  static async syncStylistData(
    clerkUser: any,
    onboardingData: StylistOnboardingData
  ): Promise<{ success: boolean; stylistId?: string; error?: string }> {
    logger.warn('⚠️ StylistSyncService.syncStylistData is deprecated. Use SimpleSignupService.createStylistUser instead.');
    
    // Import SimpleSignupService dynamically to avoid circular dependencies
    const { SimpleSignupService } = await import('./simple-signup-service');
    
    try {
      // Convert StylistOnboardingData to SimpleStylistOnboardingData format
      const simpleOnboardingData = {
        first_name: onboardingData.first_name,
        last_name: onboardingData.last_name,
        phone_number: onboardingData.phone_number,
        avatar: onboardingData.avatar ? new File([], onboardingData.avatar) : null,
        location: onboardingData.location,
        location_details: onboardingData.location_details,
        experience: onboardingData.experience,
        headline: onboardingData.headline,
        specialties: onboardingData.specialties,
        bio: onboardingData.bio,
        cover_image: onboardingData.cover_image,
        portfolio: onboardingData.portfolio,
        user_type: 'stylist' as const, // Add missing user_type property
      };
      
      const result = await SimpleSignupService.createStylistUser(clerkUser, simpleOnboardingData);
      
      if (result.success) {
        return { success: true, stylistId: clerkUser.id };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error: any) {
      logger.error('❌ Stylist sync failed:', error);
      return { success: false, error: error.message };
    }
  }
}