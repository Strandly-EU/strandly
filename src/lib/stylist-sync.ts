import { createDirectus, rest, createItem, updateItem, readItems, uploadFiles } from '@directus/sdk';
import { hybridAuth } from './auth-hybrid';

const directus = createDirectus(import.meta.env.VITE_DIRECTUS_URL).with(rest());

export interface StylistOnboardingData {
  // Personal Information
  first_name: string;
  last_name: string;
  phone_number: string;
  avatar?: File | null;
  
  // Professional Information
  location: string;
  location_details?: {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
  } | null;
  experience: string;
  head_line: string;
  
  // Specialties and Bio
  specialties: string[];
  bio: string;
  
  // Images
  cover_image?: File | null;
  portfolio?: File[];
}

export class StylistSyncService {
  /**
   * Complete stylist data synchronization between Clerk and Directus
   */
  static async syncStylistData(
    clerkUser: any,
    onboardingData: StylistOnboardingData
  ): Promise<{ success: boolean; stylistId?: string; error?: string }> {
    try {
      console.log('🔄 Starting complete stylist data sync...');
      
      // Step 1: Create/Update Directus user profile
      const profileResult = await this.createOrUpdateProfile(clerkUser, onboardingData);
      if (!profileResult.success) {
        throw new Error(profileResult.error);
      }
      
      // Step 2: Create/Update stylist record
      const stylistResult = await this.createOrUpdateStylist(
        profileResult.profileId!,
        onboardingData
      );
      if (!stylistResult.success) {
        throw new Error(stylistResult.error);
      }
      
      // Step 3: Upload and link images
      if (onboardingData.avatar || onboardingData.cover_image || onboardingData.portfolio) {
        await this.uploadAndLinkImages(stylistResult.stylistId!, onboardingData);
      }
      
      // Step 4: Update Clerk metadata
      await this.updateClerkMetadata(clerkUser, onboardingData);
      
      console.log('✅ Complete stylist data sync successful');
      return { success: true, stylistId: stylistResult.stylistId };
      
    } catch (error: any) {
      console.error('❌ Stylist data sync failed:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Create or update user profile in Directus
   */
  private static async createOrUpdateProfile(
    clerkUser: any,
    onboardingData: StylistOnboardingData
  ): Promise<{ success: boolean; profileId?: string; error?: string }> {
    try {
      // Check if profile already exists
      const existingProfiles = await directus.request(
        readItems('profiles', {
          filter: { clerk_user_id: { _eq: clerkUser.id } }
        })
      );
      
      const profileData = {
        clerk_user_id: clerkUser.id,
        first_name: onboardingData.first_name,
        last_name: onboardingData.last_name,
        email: clerkUser.primaryEmailAddress?.emailAddress,
        phone_number: onboardingData.phone_number,
        user_type: 'stylist',
        is_verified: clerkUser.emailAddresses.some((e: any) => e.verification.status === 'verified'),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      let profileId: string;
      
      if (existingProfiles.length > 0) {
        // Update existing profile
        profileId = existingProfiles[0].id;
        await directus.request(updateItem('profiles', profileId, profileData));
        console.log('📝 Updated existing profile:', profileId);
      } else {
        // Create new profile
        const newProfile = await directus.request(createItem('profiles', profileData));
        profileId = newProfile.id;
        console.log('✨ Created new profile:', profileId);
      }
      
      return { success: true, profileId };
      
    } catch (error: any) {
      console.error('❌ Profile sync failed:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Create or update stylist record in Directus
   */
  private static async createOrUpdateStylist(
    profileId: string,
    onboardingData: StylistOnboardingData
  ): Promise<{ success: boolean; stylistId?: string; error?: string }> {
    try {
      // Check if stylist record already exists
      const existingStylists = await directus.request(
        readItems('stylists', {
          filter: { profile: { _eq: profileId } }
        })
      );
      
      const stylistData = {
        profile: profileId,
        business_name: `${onboardingData.first_name} ${onboardingData.last_name}`,
        business_address: onboardingData.location_details?.address || onboardingData.location,
        business_phone: onboardingData.phone_number,
        business_email: '', // Will be set from profile
        location_address: onboardingData.location_details?.address || onboardingData.location,
        location_city: onboardingData.location_details?.city || '',
        location_country: onboardingData.location_details?.country || '',
        location_latitude: onboardingData.location_details?.latitude?.toString() || '',
        location_longitude: onboardingData.location_details?.longitude?.toString() || '',
        years_experience: onboardingData.experience,
        specialties: onboardingData.specialties.join(', '),
        bio: onboardingData.bio,
        headline: onboardingData.head_line,
        is_featured: false,
        ratings: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      let stylistId: string;
      
      if (existingStylists.length > 0) {
        // Update existing stylist
        stylistId = existingStylists[0].id;
        await directus.request(updateItem('stylists', stylistId, stylistData));
        console.log('📝 Updated existing stylist:', stylistId);
      } else {
        // Create new stylist
        const newStylist = await directus.request(createItem('stylists', stylistData));
        stylistId = newStylist.id;
        console.log('✨ Created new stylist:', stylistId);
      }
      
      return { success: true, stylistId };
      
    } catch (error: any) {
      console.error('❌ Stylist record sync failed:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Upload and link images to stylist record
   */
  private static async uploadAndLinkImages(
    stylistId: string,
    onboardingData: StylistOnboardingData
  ): Promise<void> {
    try {
      const updates: any = {};
      
      // Upload avatar if provided
      if (onboardingData.avatar) {
        const avatarData = new FormData();
        avatarData.append('file', onboardingData.avatar);
        const avatarResponse = await directus.request(uploadFiles(avatarData));
        
        // Update profile with avatar
        const profile = await directus.request(
          readItems('stylists', {
            filter: { id: { _eq: stylistId } },
            fields: ['profile']
          })
        );
        
        if (profile.length > 0) {
          await directus.request(updateItem('profiles', profile[0].profile, {
            avatar: avatarResponse.id
          }));
        }
      }
      
      // Upload cover image if provided
      if (onboardingData.cover_image) {
        const coverData = new FormData();
        coverData.append('file', onboardingData.cover_image);
        const coverResponse = await directus.request(uploadFiles(coverData));
        updates.cover_image = coverResponse.id;
      }
      
      // Upload portfolio images if provided
      if (onboardingData.portfolio && onboardingData.portfolio.length > 0) {
        const portfolioData = new FormData();
        onboardingData.portfolio.forEach(file => {
          portfolioData.append('files[]', file);
        });
        const portfolioResponse = await directus.request(uploadFiles(portfolioData));
        updates.portfolio = (portfolioResponse as any[]).map(file => file.id);
      }
      
      // Update stylist record with image IDs
      if (Object.keys(updates).length > 0) {
        await directus.request(updateItem('stylists', stylistId, updates));
        console.log('🖼️ Images uploaded and linked successfully');
      }
      
    } catch (error: any) {
      console.error('❌ Image upload failed:', error);
      throw error;
    }
  }
  
  /**
   * Update Clerk user metadata
   */
  private static async updateClerkMetadata(
    clerkUser: any,
    onboardingData: StylistOnboardingData
  ): Promise<void> {
    try {
      await clerkUser.update({
        publicMetadata: {
          userType: 'stylist',
          location: onboardingData.location,
          experience: onboardingData.experience,
          specialties: onboardingData.specialties,
          profileComplete: true
        }
      });
      console.log('👤 Clerk metadata updated successfully');
    } catch (error: any) {
      console.error('❌ Clerk metadata update failed:', error);
      throw error;
    }
  }
  
  /**
   * Verify stylist data is properly synced
   */
  static async verifyStylistSync(clerkUserId: string): Promise<{
    profileExists: boolean;
    stylistExists: boolean;
    hasImages: boolean;
    data: any;
  }> {
    try {
      // Check profile
      const profiles = await directus.request(
        readItems('profiles', {
          filter: { clerk_user_id: { _eq: clerkUserId } }
        })
      );
      
      const profileExists = profiles.length > 0;
      let stylistExists = false;
      let hasImages = false;
      let data = null;
      
      if (profileExists) {
        // Check stylist record
        const stylists = await directus.request(
          readItems('stylists', {
            filter: { profile: { _eq: profiles[0].id } }
          })
        );
        
        stylistExists = stylists.length > 0;
        
        if (stylistExists) {
          data = stylists[0];
          hasImages = !!(data.cover_image || (data.portfolio && data.portfolio.length > 0));
        }
      }
      
      return {
        profileExists,
        stylistExists,
        hasImages,
        data
      };
      
    } catch (error: any) {
      console.error('❌ Stylist sync verification failed:', error);
      return {
        profileExists: false,
        stylistExists: false,
        hasImages: false,
        data: null
      };
    }
  }
}
